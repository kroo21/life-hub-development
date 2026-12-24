/* Life Hub Kitchen v647 — recipe cover intent.
 * Only explicit cover changes may trigger URL validation, upload, or removal.
 * Editing an existing recipe must preserve its uploaded R2 cover unchanged.
 */
(function(root){
 'use strict';
 function intent({original='',file=null,remove=false,enteredUrl='',urlEdited=false}={}){
  if(file)return{action:'upload',file};
  if(remove)return{action:'remove'};
  if(urlEdited){
   const url=String(enteredUrl||'').trim();
   if(!url)return{action:'keep'}; // Clearing text alone never deletes a cover.
   if(!/^https:\/\/[^/\s?#]+(?:[/?#]\S*)?$/i.test(url)){
    throw new Error('Image URL must start with https://. Leave it blank to keep your existing photo, or select Remove cover.');
   }
   if(url===String(original||'').trim())return{action:'keep'};
   return{action:'replace-url',url};
  }
  // Explicitly keep any previous uploaded R2 URL, external URL or no photo.
  return{action:'keep'};
 }
 root.LifeHubKitchenPhotoV647={intent};
})(typeof window!=='undefined'?window:globalThis);
