const { app, BrowserWindow } = require('electron');
function createWindow(){const win=new BrowserWindow({width:1440,height:920,minWidth:900,minHeight:650,webPreferences:{contextIsolation:true,nodeIntegration:false}});win.loadURL(process.env.VITE_DEV_SERVER_URL||'http://localhost:5173');}
app.whenReady().then(createWindow);app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit();});
