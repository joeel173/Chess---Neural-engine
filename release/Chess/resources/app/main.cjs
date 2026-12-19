const {app,BrowserWindow,session,ipcMain}=require('electron')
const path=require('node:path')
const fs=require('node:fs')
const folder=app.isPackaged ? path.resolve(path.dirname(process.execPath),'..','..') : __dirname
const data=path.join(folder,process.argv.includes('--verify-chess')?'perfil-pruebas':'perfil')
try{
 if(app.isPackaged&&!fs.existsSync(path.join(folder,'scripts','pack.mjs')))throw Error('Modo instalado')
 fs.mkdirSync(data,{recursive:true})
 fs.accessSync(data,fs.constants.W_OK)
 app.setPath('userData',data)
}catch(error){ if(process.argv.includes('--verify-chess'))throw error; /* En instalaciones protegidas se usa el perfil normal de Electron. */ }
app.whenReady().then(()=>{
 if(fs.existsSync(path.join(folder,'scripts','pack.mjs'))){
  const exportsDir=path.join(process.argv.includes('--verify-chess')?data:folder,'Modelos')
  fs.mkdirSync(exportsDir,{recursive:true})
  session.defaultSession.on('will-download',(event,item)=>{
   if(!item.getURL().startsWith('blob:')||!/^Chess-\d+\.(json|pgn)$/.test(item.getFilename())){event.preventDefault();return}
   item.setSavePath(path.join(exportsDir,'Chess-'+Date.now()+path.extname(item.getFilename())))
  })
 }
 session.defaultSession.setPermissionRequestHandler((wc,p,cb)=>cb(false))
 const win=new BrowserWindow({width:1720,height:1000,minWidth:920,minHeight:660,backgroundColor:'#0a0f16',autoHideMenuBar:true,show:false,webPreferences:{preload:path.join(__dirname,'preload.cjs'),nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true}})
 ipcMain.handle('window:fullscreen',(event,action)=>{
  if(event.sender!==win.webContents)return false
  const next=action==='exit'?false:!win.isFullScreen()
  win.setFullScreen(next)
  return next
 })
 win.removeMenu()
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
 win.webContents.on('will-navigate',e=>e.preventDefault())
 if(process.argv.includes('--verify-chess')&&process.argv.includes('--smoke-check')){
  const report=path.join(data,'native-check.json')
  const finish=(ok,result)=>{fs.writeFileSync(report,JSON.stringify({ok,result,profile:data}));app.exit(ok?0:1)}
  setTimeout(()=>finish(false,'Timed out'),30000)
  win.webContents.once('did-finish-load',async()=>{
   try{
    const status=await win.webContents.executeJavaScript(`(async()=>{
     for(let i=0;i<100&&!document.querySelector('.play .row');i++)await new Promise(r=>setTimeout(r,150))
     document.querySelectorAll('nav button')[2].click()
     await new Promise(r=>setTimeout(r,600))
     return {moves:document.querySelectorAll('.play .row').length,arena:!!document.querySelector('.arena:not([inert]) .startLab'),secure:!!crypto.subtle}
    })()`)
    fs.writeFileSync(path.join(data,'native-arena.png'),(await win.webContents.capturePage()).toPNG())
    finish(status.moves>0&&status.arena&&status.secure,status)
   }catch(e){finish(false,String(e))}
  })
 }else win.once('ready-to-show',()=>{if(!process.argv.includes('--verify-chess')) win.maximize()
 win.show()})
 win.loadFile(path.join(__dirname,'dist','index.html'))
})
app.on('window-all-closed',()=>app.quit())
