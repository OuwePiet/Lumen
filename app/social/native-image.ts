"use client"
import {uploadImage} from "deso-protocol"
import {viaModernIdentity} from "../deso-identity-modern"
export async function uploadNativeImage(key:string,file:File){
 const jwt=await viaModernIdentity.jwt()
 const result=await uploadImage({UserPublicKeyBase58Check:key,file,JWT:jwt})
 const url=new URL(result.ImageURL)
 if(url.protocol!=="https:"||url.username||url.password)throw new Error("INVALID_IMAGE_URL")
 return {imageUrl:result.ImageURL}
}