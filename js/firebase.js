// Firebase + Cloudinary (config pública del cliente: es seguro tenerla en el front)
import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getFirestore,collection,doc,getDocs,getDoc,addDoc,setDoc,updateDoc,deleteDoc,query,orderBy,arrayRemove} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {getAuth,signInWithEmailAndPassword,signOut,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const app=initializeApp({
  apiKey:"AIzaSyBnkKP1Phnibv4Hm1EvSz1Iza5ZZ7lReR4",
  authDomain:"armain-130f2.firebaseapp.com",
  projectId:"armain-130f2",
  storageBucket:"armain-130f2.firebasestorage.app",
  messagingSenderId:"211891285972",
  appId:"1:211891285972:web:80454fbfba6ea5b34e7041"
});
export const db=getFirestore(app), auth=getAuth(app);
export {collection,doc,getDocs,getDoc,addDoc,setDoc,updateDoc,deleteDoc,query,orderBy,arrayRemove,signInWithEmailAndPassword,signOut,onAuthStateChanged};

export const CLOUD="ty0dnhzy", PRESET="armain_unsigned"; // preset "Unsigned" creado en Cloudinary

// Sube imagen o video a Cloudinary (sin API secret en el navegador)
export function upload(file,onp){
  return new Promise((ok,ko)=>{
    const x=new XMLHttpRequest(), f=new FormData();
    x.open("POST",`https://api.cloudinary.com/v1_1/${CLOUD}/auto/upload`);
    x.upload.onprogress=e=>e.lengthComputable&&onp&&onp(Math.round(e.loaded/e.total*100));
    x.onload=()=>{let r={};try{r=JSON.parse(x.responseText)}catch{}
      x.status<300?ok({url:r.secure_url,type:r.resource_type==="video"?"video":"image"}):ko(new Error(r.error?.message||"No se pudo subir el archivo"))};
    x.onerror=()=>ko(new Error("Sin conexión"));
    f.append("file",file);f.append("upload_preset",PRESET);x.send(f);
  });
}
// URL optimizada (formato/calidad/ancho automáticos)
export const opt=(m,w=800)=>!m?"":m.url.replace("/upload/",m.type==="video"?"/upload/q_auto/":`/upload/f_auto,q_auto,w_${w}/`);
export const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export const money=n=>"$ "+Number(n||0).toLocaleString("es-AR");
