// Six sRGB swatches, headpiece, ear length, optional 24×24 monochrome insignia.
// Only this bounded format travels across the network.
export const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
export const side=24
// A legacy seal may be followed by up to 512 eight-character 3D brush samples.
export const maxDabs=512
export const validDesign=s=>typeof s==='string'&&(s.length===38||s.length>=134&&s.length<=134+8*maxDabs&&(s.length-134)%8===0)&&/^[a-fA-F0-9]{36}[0-3][0-2][a-zA-Z0-9_-]*$/.test(s)
export function library(source,owned){
 const out={}
 for(const k of owned)if(validDesign(source?.[k]))out[k]=source[k]
 return out
}
export function packMask(pixels){
 if(!pixels.some(Boolean))return ''
 let code=''
 for(let i=0;i<side*side;i+=6){
  let value=0
  for(let j=0;j<6;j++)value|=Number(!!pixels[i+j])<<j
  code+=alphabet[value]
 }
 return code
}
export function maskPixels(text){
 const out=new Uint8Array(side*side)
 if(text?.length===96)for(let i=0;i<out.length;i++)out[i]=(alphabet.indexOf(text[i/6|0])>>(i%6))&1
 return out
}
export function designParts(code){
 if(!validDesign(code))return null
 return {colors:code.slice(0,36).match(/.{6}/g).map(x=>'#'+x),crest:+code[36],ears:+code[37],mask:code.slice(38,134),paint:code.slice(134)}
}
export const defaultColors=[
 '7083968494ac171d2eacbacdff782cfad379','ddecfffcfeff5886adefffff56eaff4478cd',
 '7462978773ad18122c997ec4c089fffaa8ec','8194aa9cb1c649332bffe0aeffc657be332d',
 '6a8290d0d6d1192834ff922540ffe4eefdff','a9552b985331381916e8bd83ffad4bfff3cd',
 'cc8145b57746251a2dffe6aefbe468d91d52','34546239556513212c9fffee5df4d6e39861'
]
export function original(k,type){
 return defaultColors[k]?defaultColors[k]+'01':([...type.coat.slice(0,4),type.color,'#f6cb87'].join('').replaceAll('#','')+'01')
}
export const palettes=[
 ['Kutup','deeefbabcde3435776f0faff2ae0ff163671'],
 ['Lav','4814279f2d2b281b29ee9861ffce52ffd896'],
 ['Gece','211c3d4c326a131024bb90f1d46cff72dcff'],
 ['Orman','2857545a9066213e43c3dd7fbfff38fff3b8'],
 ['Bakır','804128c47643382b26ffe6afb7fbff562725']
]

