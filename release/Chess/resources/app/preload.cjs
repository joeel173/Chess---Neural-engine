const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('chessWindow',{
 toggle:()=>ipcRenderer.invoke('window:fullscreen','toggle'),
 exit:()=>ipcRenderer.invoke('window:fullscreen','exit')
})
