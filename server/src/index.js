import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import OpenAI from 'openai';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';

const app=express();
app.set('trust proxy',1);
app.disable('x-powered-by');
app.use(helmet({crossOriginResourcePolicy:false}));
const allowedOrigins=(process.env.CLIENT_ORIGIN||'').split(',').map(value=>value.trim()).filter(Boolean).map(value=>{try{return new URL(value.includes('://')?value:`https://${value}`).origin;}catch{return '';}}).filter(Boolean);
app.use(cors({origin:(origin,callback)=>{if(!origin||allowedOrigins.includes(origin))return callback(null,true);return callback(new Error('Origin is not allowed by CORS.'));}}));
const authLimiter=rateLimit({windowMs:15*60*1000,max:10,standardHeaders:true,legacyHeaders:false,message:{error:'Too many account attempts. Please try again later.'}});
app.use(express.json({limit:'1mb'}));
app.use('/api',rateLimit({windowMs:60000,max:50,standardHeaders:true,legacyHeaders:false}));
app.use('/api/seo',rateLimit({windowMs:15*60*1000,max:12,standardHeaders:true,legacyHeaders:false,message:{error:'AI request limit reached. Please try again later.'}}));
const User=mongoose.model('User',new mongoose.Schema({email:{type:String,unique:true,required:true},passwordHash:{type:String,required:true},role:{type:String,default:'user'},plan:{type:String,default:'free'}},{timestamps:true}));
const SavedAsset=mongoose.model('SavedAsset',new mongoose.Schema({owner:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true,index:true},title:{type:String,required:true,maxlength:100},topic:{type:String,default:'',maxlength:1500},data:{type:mongoose.Schema.Types.Mixed,required:true}},{timestamps:true}));
const AdminSetting=mongoose.model('AdminSetting',new mongoose.Schema({key:{type:String,unique:true,required:true},value:{type:mongoose.Schema.Types.Mixed,default:{}}},{timestamps:true}));
const AdminAudit=mongoose.model('AdminAudit',new mongoose.Schema({actor:{type:mongoose.Schema.Types.ObjectId,ref:'User'},action:{type:String,required:true},target:{type:String,default:''},details:{type:mongoose.Schema.Types.Mixed,default:{}},ip:{type:String,default:''}},{timestamps:true}));
const UsageEvent=mongoose.model('UsageEvent',new mongoose.Schema({owner:{type:mongoose.Schema.Types.ObjectId,ref:'User',index:true},tool:{type:String,required:true},status:{type:Number,default:0}},{timestamps:true}));
const requireDatabase=(_req,res,next)=>mongoose.connection.readyState===1?next():res.status(503).json({error:'Account storage is temporarily unavailable. Please try again later.'});
const asyncRoute=fn=>(req,res,next)=>Promise.resolve(fn(req,res,next)).catch(next);
const requireAuth=async(req,res,next)=>{try{const header=req.headers.authorization||'';const token=header.startsWith('Bearer ')?header.slice(7):'';if(!token)return res.status(401).json({error:'Sign in to use your cloud workspace.'});const payload=jwt.verify(token,process.env.JWT_SECRET);const user=await User.findById(payload.id).select('_id email role plan');if(!user)return res.status(401).json({error:'Account not found.'});req.user=user;next();}catch(_e){res.status(401).json({error:'Invalid or expired session.'});}};


const requireAdmin=(req,res,next)=>req.user?.role==='admin'?next():res.status(403).json({error:'Administrator access required.'});
const auditAdmin=async(req,action,target='',details={})=>{try{await AdminAudit.create({actor:req.user?._id,action,target,details,ip:req.ip||''});}catch(e){console.error('Admin audit write failed:',e.message);}};
app.use('/api/admin',requireDatabase,requireAuth,requireAdmin);
app.get('/api/admin/overview',asyncRoute(async(req,res)=>{
  const [users,admins,assets,seoRequests,recentUsers,recentAudit]=await Promise.all([
    User.countDocuments(),User.countDocuments({role:'admin'}),SavedAsset.countDocuments(),UsageEvent.countDocuments(),
    User.find().select('email role plan createdAt').sort({createdAt:-1}).limit(6).lean(),
    AdminAudit.find().sort({createdAt:-1}).limit(8).lean()
  ]);
  res.json({overview:{users,admins,savedAssets:assets,seoRequests},recentUsers,recentAudit});
}));
app.get('/api/admin/users',asyncRoute(async(req,res)=>{
  const q=String(req.query.q||'').trim().slice(0,120);
  const page=Math.max(1,Number(req.query.page)||1),limit=25;
  const safeQuery=q.replace(/[^a-zA-Z0-9.@+_-]/g,'');
  const filter=safeQuery?{email:{$regex:safeQuery,$options:'i'}}:{};
  const [users,total]=await Promise.all([User.find(filter).select('email role plan createdAt').sort({createdAt:-1}).skip((page-1)*limit).limit(limit).lean(),User.countDocuments(filter)]);
  res.json({users,total,page,pages:Math.max(1,Math.ceil(total/limit))});
}));
app.patch('/api/admin/users/:id',asyncRoute(async(req,res)=>{
  if(!mongoose.isValidObjectId(req.params.id))return res.status(400).json({error:'Invalid user ID.'});
  const updates={};
  if(['user','admin'].includes(req.body.role))updates.role=req.body.role;
  if(['free','pro','business'].includes(req.body.plan))updates.plan=req.body.plan;
  if(!Object.keys(updates).length)return res.status(400).json({error:'Choose a valid role or plan.'});
  if(req.params.id===String(req.user._id)&&updates.role==='user')return res.status(400).json({error:'You cannot remove your own administrator role.'});
  const target=await User.findById(req.params.id);
  if(!target)return res.status(404).json({error:'User not found.'});
  if(target.role==='admin'&&updates.role==='user'&&await User.countDocuments({role:'admin'})<=1)return res.status(409).json({error:'At least one administrator must remain.'});
  Object.assign(target,updates);await target.save();
  await auditAdmin(req,'user.update',String(target._id),updates);
  res.json({user:{id:String(target._id),email:target.email,role:target.role,plan:target.plan}});
}));
app.delete('/api/admin/users/:id',asyncRoute(async(req,res)=>{
  if(!mongoose.isValidObjectId(req.params.id))return res.status(400).json({error:'Invalid user ID.'});
  if(req.params.id===String(req.user._id))return res.status(400).json({error:'You cannot delete your own administrator account here.'});
  const target=await User.findById(req.params.id);
  if(!target)return res.status(404).json({error:'User not found.'});
  if(target.role==='admin'&&await User.countDocuments({role:'admin'})<=1)return res.status(409).json({error:'Cannot delete the last administrator.'});
  await SavedAsset.deleteMany({owner:target._id});await User.deleteOne({_id:target._id});
  await auditAdmin(req,'user.delete',String(target._id),{email:target.email});
  res.json({ok:true});
}));
app.get('/api/admin/services',asyncRoute(async(_req,res)=>{
  const settings=await AdminSetting.findOne({key:'platform'}).lean();
  res.json({services:{database:mongoose.connection.readyState===1,ai:Boolean(process.env.AI_API_KEY),youtube:Boolean(process.env.YOUTUBE_API_KEY),jwt:Boolean(process.env.JWT_SECRET&&process.env.JWT_SECRET.length>=32),aiModel:process.env.AI_MODEL||'gpt-4o-mini',aiBaseUrlConfigured:Boolean(process.env.AI_BASE_URL)},settings:settings?.value||{tools:{seoStudio:true,keywordLab:true,titleGenerator:true,descriptionBuilder:true,tagsHashtags:true,channelAudit:true,competitorCompare:true,channelPlanner:true},maintenanceMode:false}});
}));
app.patch('/api/admin/settings',asyncRoute(async(req,res)=>{
  const current=await AdminSetting.findOne({key:'platform'})||new AdminSetting({key:'platform',value:{}});
  const incoming=req.body||{},allowedTools=['seoStudio','keywordLab','titleGenerator','descriptionBuilder','tagsHashtags','channelAudit','competitorCompare','channelPlanner'];
  const tools={...(current.value?.tools||{})};
  if(incoming.tools&&typeof incoming.tools==='object')for(const key of allowedTools)if(typeof incoming.tools[key]==='boolean')tools[key]=incoming.tools[key];
  const maintenanceMode=typeof incoming.maintenanceMode==='boolean'?incoming.maintenanceMode:Boolean(current.value?.maintenanceMode);
  current.value={tools,maintenanceMode};await current.save();
  await auditAdmin(req,'settings.update','platform',{tools,maintenanceMode});
  res.json({settings:current.value});
}));
app.get('/api/admin/audit',asyncRoute(async(req,res)=>{
  const logs=await AdminAudit.find().populate('actor','email').sort({createdAt:-1}).limit(100).lean();
  res.json({logs:logs.map(x=>({id:String(x._id),actor:x.actor?.email||'System',action:x.action,target:x.target,details:x.details,ip:x.ip,createdAt:x.createdAt}))});
}));

app.use('/api/seo',requireDatabase,requireAuth);
app.use('/api/seo',asyncRoute(async(req,res,next)=>{
  const started=Date.now();
  res.on('finish',()=>{UsageEvent.create({owner:req.user?._id,tool:req.path,status:res.statusCode}).catch(e=>console.error('Usage telemetry failed:',e.message));});
  const settings=await AdminSetting.findOne({key:'platform'}).lean();
  const path=req.path;
  const key=path==='/keywords'?'keywordLab':path==='/channel-audit'?'channelAudit':path==='/competitor-compare'?'competitorCompare':path==='/ideas'?'channelPlanner':path==='/generate'?({ 'Title Generator':'titleGenerator','Description Builder':'descriptionBuilder','Tags & Hashtags':'tagsHashtags','SEO Studio':'seoStudio' }[String(req.body.tool||'SEO Studio')]||'seoStudio'):path==='/analyze'?'channelAudit':null;
  if(key&&settings?.value?.tools?.[key]===false)return res.status(403).json({error:'This SEO tool is currently disabled by the administrator.'});
  next();
}));
const aiClient=()=>{if(!process.env.AI_API_KEY)throw new Error('AI_API_KEY is not configured on the server.');return new OpenAI({apiKey:process.env.AI_API_KEY,baseURL:process.env.AI_BASE_URL||undefined});};
const askAI=async(system,user,temperature=.6)=>{const r=await aiClient().chat.completions.create({model:process.env.AI_MODEL||'gpt-4o-mini',temperature,response_format:{type:'json_object'},messages:[{role:'system',content:system},{role:'user',content:user}]});return JSON.parse(r.choices[0].message.content);};
app.get('/api/health',(_req,res)=>res.json({ok:true,service:'Your SEO',database:mongoose.connection.readyState===1?'connected':'disconnected',features:{auth:mongoose.connection.readyState===1&&Boolean(process.env.JWT_SECRET&&process.env.JWT_SECRET.length>=32),ai:Boolean(process.env.AI_API_KEY),youtube:Boolean(process.env.YOUTUBE_API_KEY)}}));
app.get('/api/auth/me',requireDatabase,async(req,res)=>{try{const header=req.headers.authorization||'';const token=header.startsWith('Bearer ')?header.slice(7):'';if(!token)return res.status(401).json({error:'Authentication required.'});const payload=jwt.verify(token,process.env.JWT_SECRET);const user=await User.findById(payload.id).select('email role plan');if(!user)return res.status(401).json({error:'Account not found.'});res.json({user});}catch(_e){res.status(401).json({error:'Invalid or expired session.'});}});
app.post('/api/auth/register',authLimiter,requireDatabase,async(req,res)=>{try{if(!process.env.JWT_SECRET||process.env.JWT_SECRET.length<32)return res.status(503).json({error:'Authentication is not configured on the server.'});const email=String(req.body.email||'').trim().toLowerCase(),password=String(req.body.password||'');if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||password.length<8||Buffer.byteLength(password,'utf8')>72)return res.status(400).json({error:'Enter a valid email and a password between 8 and 72 UTF-8 bytes.'});const bootstrapAdmin=String(process.env.ADMIN_EMAIL||'').trim().toLowerCase()===email;const user=await User.create({email,passwordHash:await bcrypt.hash(password,12),role:bootstrapAdmin?'admin':'user'});const token=jwt.sign({id:user.id,role:user.role},process.env.JWT_SECRET,{expiresIn:'7d'});res.status(201).json({token,user:{email:user.email,role:user.role,plan:user.plan}});}catch(e){res.status(400).json({error:e.code===11000?'Email already registered.':'Registration failed.'});}});
app.get('/api/workspace/assets',requireDatabase,requireAuth,asyncRoute(async(req,res)=>{const assets=await SavedAsset.find({owner:req.user._id}).sort({createdAt:-1}).limit(100).lean();res.json({assets:assets.map(a=>({id:String(a._id),title:a.title,topic:a.topic,date:a.createdAt.toISOString(),data:a.data}))});}));
app.post('/api/workspace/assets',requireDatabase,requireAuth,asyncRoute(async(req,res)=>{const title=String(req.body.title||'').trim().slice(0,100),topic=String(req.body.topic||'').trim().slice(0,1500),data=req.body.data;if(!title||!data||typeof data!=='object')return res.status(400).json({error:'A title and result data are required.'});const count=await SavedAsset.countDocuments({owner:req.user._id});if(count>=100)return res.status(429).json({error:'Your workspace has reached the 100 saved-item limit.'});const asset=await SavedAsset.create({owner:req.user._id,title,topic,data});res.status(201).json({asset:{id:String(asset._id),title:asset.title,topic:asset.topic,date:asset.createdAt.toISOString(),data:asset.data}});}));
app.delete('/api/workspace/assets/:id',requireDatabase,requireAuth,asyncRoute(async(req,res)=>{if(!mongoose.isValidObjectId(req.params.id))return res.status(400).json({error:'Invalid saved item ID.'});const removed=await SavedAsset.findOneAndDelete({_id:req.params.id,owner:req.user._id});if(!removed)return res.status(404).json({error:'Saved item not found.'});res.json({ok:true});}));
app.delete('/api/auth/me',requireDatabase,requireAuth,asyncRoute(async(req,res)=>{await SavedAsset.deleteMany({owner:req.user._id});await User.deleteOne({_id:req.user._id});res.json({ok:true});}));
app.post('/api/auth/login',authLimiter,requireDatabase,async(req,res)=>{try{if(!process.env.JWT_SECRET||process.env.JWT_SECRET.length<32)return res.status(503).json({error:'Authentication is not configured on the server.'});const user=await User.findOne({email:String(req.body.email||'').trim().toLowerCase()});const password=String(req.body.password||'');if(Buffer.byteLength(password,'utf8')>72||!user||!await bcrypt.compare(password,user.passwordHash))return res.status(401).json({error:'Invalid email or password.'});const token=jwt.sign({id:user.id,role:user.role},process.env.JWT_SECRET,{expiresIn:'7d'});res.json({token,user:{email:user.email,role:user.role,plan:user.plan}});}catch(e){res.status(503).json({error:'Authentication database unavailable.'});}});
app.post('/api/seo/generate',async(req,res)=>{try{
  const topic=String(req.body.topic||'').trim().slice(0,1500);
  if(!topic)return res.status(400).json({error:'Topic is required.'});
  const tool=String(req.body.tool||'SEO Studio');
  const prompts={
    'SEO Studio':'You are an expert YouTube SEO strategist. Return JSON with titleOptions (5), recommendedTitle, description, tags (15-25), hashtags (3-5), primaryKeyword, secondaryKeywords (8), thumbnailIdeas (3), chapters (labels only, no invented timestamps), seoChecklist (5). Never promise virality or fabricate metrics. Avoid keyword stuffing.',
    'Title Generator':'You are a YouTube title strategist. Return JSON with titleOptions (10), recommendedTitle, primaryKeyword, and a short rationale. Make titles specific, readable, accurate and varied. Do not use misleading clickbait or promise virality.',
    'Description Builder':'You are a YouTube description editor. Return JSON with openingLines, fullDescription, suggestedChapters (labels only, no invented timestamps), relevantHashtags (3-5), and pinnedCommentIdea. Do not invent links, sponsors or claims.',
    'Tags & Hashtags':'You are a YouTube metadata specialist. Return JSON with tags (15-25), hashtags (3-5), primaryKeyword, secondaryKeywords (8), and relevanceNote. Avoid repetition and keyword stuffing. Never fabricate search volume.'
  };
  const system=prompts[tool]||prompts['SEO Studio'];
  const result=await askAI(system,`Topic: ${topic}\nFormat: ${req.body.contentType||'YouTube video'}\nStyle: ${req.body.tone||'Balanced SEO'}\nLanguage: ${req.body.language||'English'}`);
  res.json({result});
}catch(e){res.status(500).json({error:e.message||'AI generation failed.'});}});
app.post('/api/seo/keywords',async(req,res)=>{try{const topic=String(req.body.topic||'').trim().slice(0,1500);if(!topic)return res.status(400).json({error:'Enter a seed topic.'});const result=await askAI('Return JSON with primaryKeyword, keywordIdeas (20), longTailKeywords (10), searchIntents (objects with keyword and intent), contentAngles (5), note. These are brainstormed ideas only; never invent search volume or difficulty.',`YouTube keyword ideas for ${topic}; format ${req.body.contentType||'video'}; language ${req.body.language||'English'}.`,.4);res.json({result});}catch(e){res.status(500).json({error:e.message||'Keyword research failed.'});}});
app.post('/api/seo/ideas',async(req,res)=>{try{const topic=String(req.body.topic||'').trim().slice(0,1500);if(!topic)return res.status(400).json({error:'Enter a topic.'});const result=await askAI('Return JSON with ideas (10 specific YouTube video ideas), audience, positioning, cautions (3). Never promise views or virality.',`Create content and positioning ideas for ${topic}. Output language: ${req.body.language||'English'}.`,.8);res.json({result});}catch(e){res.status(500).json({error:e.message||'Idea generation failed.'});}});

// Analyze a public YouTube channel and produce an evidence-based channel audit.
app.post('/api/seo/channel-audit',async(req,res)=>{
  try {
    if(!process.env.YOUTUBE_API_KEY) return res.status(503).json({error:'YOUTUBE_API_KEY is not configured on the server.'});
    const input=String(req.body.channelUrl||'').trim();
    if(!input) return res.status(400).json({error:'Paste a YouTube channel URL or @handle.'});
    let channelId='';
    let handle='';
    const handleMatch=input.match(/@([A-Za-z0-9._-]+)/);
    const idMatch=input.match(/(?:channel\/)(UC[A-Za-z0-9_-]{20,})/);
    if(idMatch) channelId=idMatch[1];
    else if(handleMatch) handle=handleMatch[1];
    else if(/^UC[A-Za-z0-9_-]{20,}$/.test(input)) channelId=input;
    else return res.status(400).json({error:'Use a channel URL containing /channel/UC… or a YouTube @handle URL.'});

    const base='https://www.googleapis.com/youtube/v3/';
    const query=channelId?'channels?part=snippet,statistics,contentDetails&id='+encodeURIComponent(channelId):'channels?part=snippet,statistics,contentDetails&forHandle='+encodeURIComponent(handle);
    const cr=await fetch(base+query+'&key='+process.env.YOUTUBE_API_KEY);
    const cd=await cr.json();
    if(!cr.ok) return res.status(502).json({error:cd.error?.message||'YouTube channel lookup failed.'});
    const channel=cd.items?.[0];
    if(!channel) return res.status(404).json({error:'Channel not found. Check the URL or handle and try again.'});
    const uploads=channel.contentDetails?.relatedPlaylists?.uploads;
    let videos=[];
    if(uploads){
      const pr=await fetch(base+'playlistItems?part=snippet,contentDetails&playlistId='+encodeURIComponent(uploads)+'&maxResults=10&key='+process.env.YOUTUBE_API_KEY);
      const pd=await pr.json();
      if(pr.ok) videos=(pd.items||[]).map(v=>({id:v.contentDetails?.videoId,title:v.snippet?.title||'',publishedAt:v.contentDetails?.videoPublishedAt||v.snippet?.publishedAt||null,description:(v.snippet?.description||'').slice(0,500)})).filter(v=>v.id);
    }
    if(videos.length){
      const ids=videos.map(v=>v.id).join(',');
      const vr=await fetch(base+'videos?part=statistics,contentDetails&id='+encodeURIComponent(ids)+'&key='+process.env.YOUTUBE_API_KEY);
      const vd=await vr.json();
      if(vr.ok){
        const stats=new Map((vd.items||[]).map(v=>[v.id,v.statistics||{}]));
        videos=videos.map(v=>({...v,views:Number(stats.get(v.id)?.viewCount||0),likes:Number(stats.get(v.id)?.likeCount||0),comments:Number(stats.get(v.id)?.commentCount||0)}));
      }
    }
    const subs=Number(channel.statistics?.subscriberCount||0);
    const views=Number(channel.statistics?.viewCount||0);
    const videoCount=Number(channel.statistics?.videoCount||0);
    const recentViews=videos.map(v=>v.views||0);
    const avgRecentViews=recentViews.length?Math.round(recentViews.reduce((a,b)=>a+b,0)/recentViews.length):0;
    const recentTitles=videos.map(v=>v.title);
    let recommendations={
      summary:'Public channel data collected. Configure AI_API_KEY to generate a deeper personalized strategy.',
      strengths:['Channel metadata is available for a baseline audit.'],
      opportunities:['Review recent titles for a consistent viewer promise.','Build topic clusters around the strongest recurring subjects.','Compare recent video performance with the channel baseline.'],
      actionPlan:['Refresh the next upload title and opening description.','Create one follow-up video based on a recent topic.','Review the next 10 uploads and compare public view counts.']
    };
    if(process.env.AI_API_KEY){
      try {
        recommendations=await askAI(
          'You are a rigorous YouTube channel strategist. Return JSON with summary, strengths (3), opportunities (5), contentPillars (3), nextVideoIdeas (5 objects with title, rationale, keyword), titleImprovements (5 objects with currentTitle, suggestedTitle, reason), actionPlan (7 specific actions), limitations. Use only supplied public data. Do not claim CTR, retention, impressions, demographics, revenue or causal predictions. Mark hypotheses as hypotheses.',
          JSON.stringify({channel:{title:channel.snippet?.title,description:(channel.snippet?.description||'').slice(0,2500),publishedAt:channel.snippet?.publishedAt,country:channel.snippet?.country,subscriberCount:subs,totalViews:views,totalVideos:videoCount},recentVideos:videos,averageRecentViews:avgRecentViews}),
          .35
        );
      } catch(e) { recommendations={...recommendations,aiNotice:'AI analysis unavailable: '+e.message}; }
    }
    const report={channel:{id:channel.id,title:channel.snippet?.title,description:channel.snippet?.description||'',customUrl:channel.snippet?.customUrl||'',publishedAt:channel.snippet?.publishedAt,thumbnail:channel.snippet?.thumbnails?.high?.url||channel.snippet?.thumbnails?.default?.url||''},metrics:{subscribers:subs,totalViews:views,totalVideos:videoCount,averageViewsLatestVideos:avgRecentViews,latestVideosAnalyzed:videos.length,hiddenSubscriberCount:Boolean(channel.statistics?.hiddenSubscriberCount)},recentVideos,recommendations,source:'YouTube Data API v3 public channel/video data',limitations:['Public data does not include impressions, click-through rate, audience retention, watch time by viewer segment, revenue or private demographics.','Recent video view counts are snapshots, not a measure of video quality or causal channel growth.','Keyword demand and competitor performance are not measured by this report.']};
    res.json({result:report});
  } catch(e) { res.status(500).json({error:e.message||'Channel audit failed.'}); }
});


app.post('/api/seo/competitor-compare',async(req,res)=>{
  try {
    if(!process.env.YOUTUBE_API_KEY) return res.status(503).json({error:'Channel comparison is not configured on the server yet.'});
    const inputs=Array.isArray(req.body.channelUrls)?req.body.channelUrls.slice(0,3).map(v=>String(v||'').trim()).filter(Boolean):[];
    if(inputs.length<2) return res.status(400).json({error:'Enter at least two channel URLs or @handles (maximum three).'});
    const base='https://www.googleapis.com/youtube/v3/';
    const reports=[];
    for(const input of inputs){
      const hm=input.match(/@([A-Za-z0-9._-]+)/), im=input.match(/(?:channel\/)(UC[A-Za-z0-9_-]{20,})/);
      const id=im?.[1]||(/^UC[A-Za-z0-9_-]{20,}$/.test(input)?input:'');
      if(!id&&!hm) return res.status(400).json({error:'Each entry must be a /channel/UC… URL or @handle.'});
      const q=id?'id='+encodeURIComponent(id):'forHandle='+encodeURIComponent(hm[1]);
      const cr=await fetch(base+'channels?part=snippet,statistics,contentDetails&'+q+'&key='+process.env.YOUTUBE_API_KEY);
      const cd=await cr.json();
      if(!cr.ok) return res.status(502).json({error:cd.error?.message||'YouTube channel lookup failed.'});
      const ch=cd.items?.[0]; if(!ch) return res.status(404).json({error:'One of the channels could not be found.'});
      const playlist=ch.contentDetails?.relatedPlaylists?.uploads;
      let videos=[];
      if(playlist){
        const pr=await fetch(base+'playlistItems?part=snippet,contentDetails&playlistId='+encodeURIComponent(playlist)+'&maxResults=5&key='+process.env.YOUTUBE_API_KEY);
        const pd=await pr.json();
        if(pr.ok) videos=(pd.items||[]).map(v=>({id:v.contentDetails?.videoId,title:v.snippet?.title||'',publishedAt:v.contentDetails?.videoPublishedAt||v.snippet?.publishedAt||null})).filter(v=>v.id);
      }
      if(videos.length){
        const vr=await fetch(base+'videos?part=statistics&id='+videos.map(v=>v.id).join(',')+'&key='+process.env.YOUTUBE_API_KEY);
        const vd=await vr.json();
        if(vr.ok){const stats=new Map((vd.items||[]).map(v=>[v.id,v.statistics||{}]));videos=videos.map(v=>({...v,views:Number(stats.get(v.id)?.viewCount||0)}));}
      }
      const st=ch.statistics||{};
      reports.push({channelId:ch.id,title:ch.snippet?.title||'Untitled channel',customUrl:ch.snippet?.customUrl||'',publishedAt:ch.snippet?.publishedAt||null,subscribers:Number(st.subscriberCount||0),totalViews:Number(st.viewCount||0),totalVideos:Number(st.videoCount||0),averageRecentViews:videos.length?Math.round(videos.reduce((a,v)=>a+v.views,0)/videos.length):0,recentVideos:videos});
    }
    let insights={summary:'Public channel metrics compared. Configure the AI provider on the server for deeper strategic recommendations.',observations:['Compare recent video views relative to each channel size.','Review upload cadence and recurring topics.'],opportunities:['Study topic gaps and create original videos for underserved viewer questions.'],limitations:['This comparison uses public metadata only; it does not reveal private CTR, retention, impressions or revenue.']};
    if(process.env.AI_API_KEY){
      try{insights=await askAI('You are a careful YouTube competitive research analyst. Return JSON with summary, observations (4), opportunities (5), recommendedExperiments (3), limitations. Use only provided public metrics; do not claim causal advantages or private analytics. Flag small-sample limitations.',JSON.stringify(reports),.3);}
      catch(e){insights.aiNotice='AI comparison unavailable: '+e.message;}
    }
    res.json({result:{channels:reports,insights,method:'Public YouTube channel statistics and latest five uploads per channel.',limitations:['Public data only. Private impressions, CTR, retention, demographics and revenue are unavailable.','Recent views are snapshots and can change. Small samples should not be treated as proof of performance.']}});
  } catch(e) {res.status(500).json({error:e.message||'Channel comparison failed.'});}
});

app.post('/api/seo/analyze',async(req,res)=>{try{const match=String(req.body.url||'').match(/(?:v=|youtu\.be\/|shorts\/)([\w-]{11})/);if(!match)return res.status(400).json({error:'Enter a valid YouTube video URL.'});if(!process.env.YOUTUBE_API_KEY)return res.status(503).json({error:'YOUTUBE_API_KEY is not configured on the server.'});const response=await fetch('https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics&id='+match[1]+'&key='+process.env.YOUTUBE_API_KEY);const data=await response.json();if(!response.ok)return res.status(502).json({error:data.error?.message||'YouTube API request failed.'});if(!data.items?.length)return res.status(404).json({error:'Video not found or not public.'});const v=data.items[0];res.json({result:{title:v.snippet.title,description:v.snippet.description,channel:v.snippet.channelTitle,tags:v.snippet.tags||[],publishedAt:v.snippet.publishedAt,views:v.statistics.viewCount||'0',likes:v.statistics.likeCount||'Not available',commentCount:v.statistics.commentCount||'Not available',note:'Public metadata only. Private impressions, CTR and retention require authorized YouTube Analytics access.'}});}catch(e){res.status(500).json({error:e.message||'Video analysis failed.'});}});
app.use((err,_req,res,_next)=>{console.error(err);res.status(500).json({error:'Unexpected server error.'});});
const port=Number(process.env.PORT||4000);
async function start(){if(process.env.MONGODB_URI){try{await mongoose.connect(process.env.MONGODB_URI);console.log('MongoDB connected');const adminEmail=String(process.env.ADMIN_EMAIL||'').trim().toLowerCase();if(adminEmail){const promoted=await User.findOneAndUpdate({email:adminEmail},{$set:{role:'admin'}},{new:true});if(promoted)console.log('Configured administrator role for '+adminEmail);else console.warn('ADMIN_EMAIL account not found yet. Register this email, then restart the service to provision admin access.');}}catch(e){console.error('MongoDB connection unavailable:',e.message);}}else{console.warn('MONGODB_URI is not configured. Starting in frontend/demo-ready mode; account features remain unavailable.');}if(!process.env.JWT_SECRET||process.env.JWT_SECRET.length<32)console.warn('JWT_SECRET is missing or too short. Authentication endpoints remain unavailable until configured.');app.listen(port,'0.0.0.0',()=>console.log('VishuTube API listening on '+port));}
start().catch(e=>{console.error('Startup failed:',e.message);process.exit(1);});
