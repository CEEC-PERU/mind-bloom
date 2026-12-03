type ConfirmationButton = {text:string;style?:'cancel';onPress?:()=>void};
type ShowConfirmation = (title:string,message:string,buttons:ConfirmationButton[])=>void;

// The server must still authorize every operation; confirmation only avoids
// accidental changes and rejects prompts from an obsolete client context.
export function requestAdminConfirmation(show:ShowConfirmation,title:string,message:string,isCurrent:()=>boolean,action:()=>void):void {
  let consumed=false;
  show(title,message,[
    {text:'Cancelar',style:'cancel',onPress:()=>{consumed=true;}},
    {text:'Confirmar',onPress:()=>{if(consumed)return;consumed=true;if(isCurrent())action();}},
  ]);
}
