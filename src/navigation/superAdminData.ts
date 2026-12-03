export type AdminClient = {client_id:number;name:string};
export type AdminUser = {user_id:number;email:string;role_id:number;client_id:number|null;is_blocked:boolean|null};
export type AssignableRole = {id:number;name:'student'|'admin'|'useradmin'};
export type AdminCampaign = {campaign_id:number;name:string;description:string|null};
export type AdminProfile = {first_name:string;last_name:string};
const id=(value:unknown):value is number => typeof value==='number' && Number.isSafeInteger(value) && value>0;
const object=(value:unknown):Record<string,unknown> => {if(!value || typeof value!=='object' || Array.isArray(value))throw new Error('Invalid server response');return value as Record<string,unknown>;};

export function readAdminProfile(value:unknown):AdminProfile {
  const x=object(value);if(!(x.first_name===null||typeof x.first_name==='string')||!(x.last_name===null||typeof x.last_name==='string'))throw new Error('Invalid profile');
  return {first_name:typeof x.first_name==='string'?x.first_name:'',last_name:typeof x.last_name==='string'?x.last_name:''};
}

export function readCampaigns(value:unknown):AdminCampaign[] {
  if(!Array.isArray(value))throw new Error('Invalid campaigns');
  return value.map(item=>{const x=object(item);if(!id(x.campaign_id)||typeof x.name!=='string'||!(x.description===undefined||x.description===null||typeof x.description==='string'))throw new Error('Invalid campaign');return {campaign_id:x.campaign_id,name:x.name,description:typeof x.description==='string'?x.description:null};});
}

export function readClients(value:unknown):AdminClient[] {
  if(!Array.isArray(value))throw new Error('Invalid clients');
  return value.map(item=>{const x=object(item);if(!id(x.client_id)||typeof x.name!=='string')throw new Error('Invalid client');return {client_id:x.client_id,name:x.name};});
}
export function readUsers(value:unknown):AdminUser[] {
  if(!Array.isArray(value))throw new Error('Invalid users');
  return value.map(item=>{const x=object(item);if(!id(x.user_id)||typeof x.email!=='string'||!id(x.role_id)||!(x.client_id===null||id(x.client_id))||!(x.is_blocked===null||typeof x.is_blocked==='boolean'))throw new Error('Invalid user');return {user_id:x.user_id,email:x.email,role_id:x.role_id,client_id:x.client_id,is_blocked:x.is_blocked};});
}
export function readRoles(value:unknown):AssignableRole[] {
  if(!Array.isArray(value))throw new Error('Invalid roles');
  const result=value.map(item=>{const x=object(item);if(!id(x.id)||typeof x.name!=='string'||!['student','admin','useradmin'].includes(x.name))throw new Error('Invalid role');return {id:x.id,name:x.name as AssignableRole['name']};});
  if(result.length!==3 || new Set(result.map(role=>role.id)).size!==result.length || new Set(result.map(role=>role.name)).size!==result.length)throw new Error('Incomplete or duplicate role catalog');
  return result;
}
export function usersMatchScope(users:AdminUser[],clientId:number|null,roleId:number|null):boolean {
  return users.every(user=>(clientId===null || user.client_id===clientId) && (roleId===null || user.role_id===roleId));
}
// UI scope is only a consistency check; authorization is always server-side.
export function clientsInScope(clients:AdminClient[],scope:number|null):AdminClient[] {
  return scope===null?clients:clients.filter(client=>client.client_id===scope);
}
export function clientActionMatchesScope(clients:AdminClient[],scope:number|null,clientId:number|null):boolean {
  return clientId!==null && (scope===null||scope===clientId) && clients.some(client=>client.client_id===clientId);
}
export function profileActionMatchesScope(clients:AdminClient[],scope:number|null,clientId:number|null):boolean {
  return clientId===null ? scope===null : clientActionMatchesScope(clients,scope,clientId);
}
export function runScopedClientAction(clients:AdminClient[],scope:number|null,clientId:number|null,action:()=>void):boolean {
  if(!clientActionMatchesScope(clients,scope,clientId))return false;
  action();return true;
}
