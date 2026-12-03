import React, {useCallback, useEffect, useRef, useState} from 'react';
import {ActivityIndicator, Alert, Button, ScrollView, Text, TextInput, View} from 'react-native';
import CustomSearcher from '../components/CustomSearcher';
import {createSuperAdminService} from '../services/superAdmin.service';
import {isGlobalIdentity} from './superAdminAccess';
import {AdminClient, AdminUser, AdminCampaign, AssignableRole, readAdminProfile, readCampaigns, readClients, readRoles, readUsers, usersMatchScope, clientsInScope, clientActionMatchesScope, profileActionMatchesScope, runScopedClientAction} from './superAdminData';
import {createLatestRequestGate} from './latestRequest';
import {requestAdminConfirmation} from './superAdminConfirmation';

// Deliberately unmounted: caller supplies an authorized transport and current
// authenticated identity; backend authorization is still mandatory per request.
type Props={service:ReturnType<typeof createSuperAdminService>;authenticatedUserId:number};
const pending=['Cursos','Módulos','Evaluaciones','PreQuiz y Quiz','Flashcards','Diccionario','Rankings','Reportes','Sesiones','Requerimientos','Auditoría'];

export default function SuperAdminPanel({service,authenticatedUserId}:Props) {
  const [clients,setClients]=useState<AdminClient[]>([]),[users,setUsers]=useState<AdminUser[]>([]),[roles,setRoles]=useState<AssignableRole[]>([]);
  const [scope,setScope]=useState<number|null>(null),[filterRole,setFilterRole]=useState<number|null>(null),[version,setVersion]=useState(0);
  const [query,setQuery]=useState(''),[message,setMessage]=useState(''),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[ready,setReady]=useState(false);
  const [clientName,setClientName]=useState(''),[editingClient,setEditingClient]=useState<number|null>(null);
  const [campaigns,setCampaigns]=useState<AdminCampaign[]>([]),[campaignName,setCampaignName]=useState(''),[campaignError,setCampaignError]=useState(false);
  const [editingCampaign,setEditingCampaign]=useState<number|null>(null);
  const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[targetClient,setTargetClient]=useState<number|null>(null),[targetRole,setTargetRole]=useState<number|null>(null),[editingUser,setEditingUser]=useState<AdminUser|null>(null);
  const [editingProfile,setEditingProfile]=useState<AdminUser|null>(null),[firstName,setFirstName]=useState(''),[lastName,setLastName]=useState(''),[profileLoading,setProfileLoading]=useState(false),[profileError,setProfileError]=useState(false);
  const generation=useRef(createLatestRequestGate());
  const busyRef=useRef(false);
  const onSearch=useCallback((text:string)=>setQuery(text),[]);
  const clearForms=()=>{setEditingClient(null);setClientName('');setEditingUser(null);setEditingProfile(null);setFirstName('');setLastName('');setEmail('');setPassword('');setTargetClient(null);setTargetRole(null);};
  const refresh=()=>{generation.current.invalidate();setClients([]);setUsers([]);setRoles([]);setReady(false);setLoading(true);setVersion(value=>value+1);};
  const changeScope=(id:number|null)=>{generation.current.invalidate();clearForms();setClients([]);setUsers([]);setRoles([]);setReady(false);setLoading(true);setScope(id);};
  const changeRole=(id:number|null)=>{generation.current.invalidate();clearForms();setClients([]);setUsers([]);setRoles([]);setReady(false);setLoading(true);setFilterRole(id);};

  useEffect(()=>{
    const controller=new AbortController(),isCurrent=generation.current.begin();
    setClients([]);setUsers([]);setRoles([]);setReady(false);setLoading(true);setMessage('');
    (async()=>{
      const identity=await service.getIdentity(controller.signal);
      if(!isGlobalIdentity(identity,authenticatedUserId))throw new Error('Unauthorized');
      const [clientData,userData,roleData]=await Promise.all([
        service.listClients(controller.signal),service.listUsers({clientId:scope??undefined,roleId:filterRole??undefined},controller.signal),service.listAssignableRoles(controller.signal),
      ]);
      const nextClients=readClients(clientData),nextUsers=readUsers(userData),nextRoles=readRoles(roleData);
      if(!usersMatchScope(nextUsers,scope,filterRole))throw new Error('Invalid scoped response');
      if(!controller.signal.aborted && isCurrent()){setClients(nextClients);setUsers(nextUsers);setRoles(nextRoles);setReady(true);setLoading(false);}
    })().catch(()=>{if(!controller.signal.aborted && isCurrent()){clearForms();setClients([]);setUsers([]);setRoles([]);setReady(false);setMessage('No se pudo verificar el acceso o cargar la información.');setLoading(false);}});
    return ()=>{controller.abort();generation.current.invalidate();};
  },[service,authenticatedUserId,scope,filterRole,version]);

  useEffect(()=>{
    const controller=new AbortController();setCampaigns([]);setCampaignName('');setEditingCampaign(null);setCampaignError(false);
    if(scope!==null)return ()=>controller.abort();
    (async()=>{const identity=await service.getIdentity(controller.signal);if(!isGlobalIdentity(identity,authenticatedUserId))throw Error('Unauthorized');const list=readCampaigns(await service.listCampaigns(controller.signal));if(!controller.signal.aborted)setCampaigns(list);})()
      .catch(()=>{if(!controller.signal.aborted){setCampaigns([]);setCampaignError(true);}});
    return ()=>controller.abort();
  },[service,authenticatedUserId,scope,version]);

  useEffect(()=>{
    const controller=new AbortController();setFirstName('');setLastName('');setProfileError(false);
    if(!editingProfile || !profileActionMatchesScope(clients,scope,editingProfile.client_id)){setProfileLoading(false);return ()=>controller.abort();}
    setProfileLoading(true);service.getUserProfile(editingProfile.user_id,controller.signal).then(value=>{const profile=readAdminProfile(value);if(!controller.signal.aborted){setFirstName(profile.first_name);setLastName(profile.last_name);setProfileLoading(false);}})
      .catch(()=>{if(!controller.signal.aborted){setProfileError(true);setProfileLoading(false);}});
    return ()=>controller.abort();
  },[service,editingProfile,scope,clients]);

  const perform=async(action:()=>Promise<unknown>)=>{
    if(busyRef.current)return;
    busyRef.current=true;generation.current.invalidate();
    setBusy(true);setMessage('');
    try{await action();setMessage('Operación completada.');refresh();}
    catch(_){generation.current.invalidate();clearForms();setClients([]);setUsers([]);setRoles([]);setReady(false);setMessage('No se pudo completar la operación. Verifique nuevamente el acceso.');}
    finally{busyRef.current=false;setBusy(false);}
  };
  const submitClient=()=>{
    if(!clientName.trim())return;
    const name=clientName.trim(),id=editingClient;
    if(id===null){if(scope!==null)return;void perform(()=>service.createClient(name));}
    else if(!runScopedClientAction(clients,scope,id,()=>void perform(()=>service.updateClient(id,name))))return;
    setClientName('');setEditingClient(null);
  };
  const submitUser=()=>{
    if(!email.trim())return;
    if(editingUser){const id=editingUser.user_id,value=email.trim();if(!runScopedClientAction(clients,scope,editingUser.client_id,()=>void perform(()=>service.updateUser(id,value))))return;}
    else if(targetClient!==null && targetRole!==null && password && roles.some(role=>role.id===targetRole)){const value={email:email.trim(),password,role_id:targetRole,client_id:targetClient};if(!runScopedClientAction(clients,scope,targetClient,()=>void perform(()=>service.createUser(value))))return;}
    else return;
    setPassword('');setEmail('');setEditingUser(null);
  };
  const confirmChange=(title:string,description:string,action:()=>Promise<unknown>)=>{
    requestAdminConfirmation((heading,body,buttons)=>Alert.alert(heading,body,buttons),title,description,generation.current.snapshot(),()=>void perform(action));
  };
  const normalized=query.trim().toLowerCase(),visibleUsers=users.filter(user=>user.email.toLowerCase().includes(normalized));
  const scopedClients=clientsInScope(clients,scope),visibleClients=scopedClients.filter(client=>client.name.toLowerCase().includes(normalized));
  return <ScrollView contentContainerStyle={{padding:20,gap:10}}>
    <Text accessibilityRole="header">Administración global</Text>
    <Text>El alcance seleccionado no concede permisos; el servidor valida cada operación.</Text>
    {loading && <ActivityIndicator accessibilityLabel="Cargando" />}
    {!!message && <Text>{message}</Text>}
    {!loading && !ready && !!message && <Button title="Reintentar" onPress={refresh} disabled={busy}/>}
    {!loading && ready && <View>
      <Text>Empresa: {scope===null?'Todas':clients.find(client=>client.client_id===scope)?.name??'Seleccionada'}</Text>
      <Button title="Todas las empresas" onPress={()=>changeScope(null)} disabled={busy||scope===null}/>
      {clients.map(client=><Button key={client.client_id} title={client.name} onPress={()=>changeScope(client.client_id)} disabled={busy||scope===client.client_id}/>)}
      <Text>Clientes: {scope===null?clients.length:clients.filter(client=>client.client_id===scope).length}</Text>
      <Text>Usuarios en el filtro: {users.length}</Text>
      {roles.map(role=><Text key={role.id}>{role.name}: {users.filter(user=>user.role_id===role.id).length}</Text>)}
      <Text>Bloqueados: {users.filter(user=>user.is_blocked===true).length}</Text>
      {scope===null && <View>
        <Text>Campañas globales — consulta, creación y edición</Text>
        {campaignError && <Text>No se pudieron cargar las campañas.</Text>}
        {campaigns.map(campaign=><Button key={campaign.campaign_id} title={`Editar ${campaign.name}`} disabled={busy} onPress={()=>{setEditingCampaign(campaign.campaign_id);setCampaignName(campaign.name);}}/>)}
        <TextInput accessibilityLabel="Nombre de campaña" value={campaignName} onChangeText={setCampaignName} placeholder="Nombre de campaña"/>
        <Button title={editingCampaign===null?'Crear campaña global':'Guardar campaña'} disabled={busy||!campaignName.trim()||campaignError||(editingCampaign!==null&&!campaigns.some(c=>c.campaign_id===editingCampaign))} onPress={()=>{const name=campaignName.trim(),id=editingCampaign;if(scope!==null||!name||(id!==null&&!campaigns.some(c=>c.campaign_id===id)))return;setCampaignName('');setEditingCampaign(null);void perform(()=>id===null?service.createCampaign(name):service.updateCampaign(id,name));}}/>
        <Text>Eliminación y asignaciones de campañas: pendientes de validación.</Text>
      </View>}
      <CustomSearcher onSearch={onSearch}/>
      <Text>Clientes</Text>
      {visibleClients.map(client=><Button key={client.client_id} title={`Editar ${client.name}`} disabled={busy} onPress={()=>{setEditingClient(client.client_id);setClientName(client.name);}}/>)}
      <TextInput accessibilityLabel="Nombre del cliente" value={clientName} onChangeText={setClientName} placeholder="Nombre del cliente"/>
      <Button title={editingClient===null?'Crear cliente':'Guardar cliente'} disabled={busy||!clientName.trim()||(editingClient===null?scope!==null:!clientActionMatchesScope(clients,scope,editingClient))} onPress={submitClient}/>
      <Text>Filtrar usuarios por rol</Text>
      <Button title="Todos los roles" disabled={busy||filterRole===null} onPress={()=>changeRole(null)}/>
      {roles.map(role=><Button key={role.id} title={role.name} disabled={busy||filterRole===role.id} onPress={()=>changeRole(role.id)}/>)}
      <Text>Usuarios</Text>
      {visibleUsers.map(user=><View key={user.user_id}>
        <Text>{user.email} — {roles.find(role=>role.id===user.role_id)?.name??'Rol no editable'} — {user.is_blocked===null?'Estado desconocido':user.is_blocked?'Bloqueado':'Activo'}</Text>
        <Button title="Editar perfil" disabled={busy||!profileActionMatchesScope(clients,scope,user.client_id)} onPress={()=>setEditingProfile(user)}/>
        {roles.some(role=>role.id===user.role_id) && <>
          <Button title="Editar correo" disabled={busy} onPress={()=>{setEditingUser(user);setEmail(user.email);setPassword('');}}/>
          <Button title={user.is_blocked===true?'Desbloquear':'Bloquear'} disabled={busy} onPress={()=>confirmChange('Confirmar cambio de estado',`${user.is_blocked===true?'Desbloquear':'Bloquear'} a ${user.email}?`,()=>service.setBlocked(user.user_id,user.is_blocked!==true))}/>
          {roles.map(role=><Button key={role.id} title={`Asignar ${role.name}`} disabled={busy||role.id===user.role_id} onPress={()=>confirmChange('Confirmar cambio de rol',`Asignar el rol ${role.name} a ${user.email}?`,()=>service.setRole(user.user_id,role.id))}/>)}
        </>}
      </View>)}
      {editingProfile && <View>
        <Text>Perfil: {editingProfile.email}</Text>
        {profileLoading && <ActivityIndicator accessibilityLabel="Cargando perfil"/>}
        {profileError && <Text>No se pudo cargar el perfil.</Text>}
        <TextInput accessibilityLabel="Nombres" value={firstName} onChangeText={setFirstName} placeholder="Nombres"/>
        <TextInput accessibilityLabel="Apellidos" value={lastName} onChangeText={setLastName} placeholder="Apellidos"/>
        <Button title="Guardar perfil" disabled={busy||profileLoading||profileError||!firstName.trim()||!lastName.trim()||!profileActionMatchesScope(clients,scope,editingProfile.client_id)} onPress={()=>{const user=editingProfile,first=firstName.trim(),last=lastName.trim();if(!first||!last||!profileActionMatchesScope(clients,scope,user.client_id))return;setEditingProfile(null);void perform(()=>service.updateUserProfile(user.user_id,first,last));}}/>
        <Button title="Cancelar edición de perfil" disabled={busy} onPress={()=>setEditingProfile(null)}/>
      </View>}
      <Text>{editingUser?'Editar usuario':'Crear usuario'}</Text>
      <TextInput accessibilityLabel="Correo" value={email} onChangeText={setEmail} autoCapitalize="none" placeholder="Correo"/>
      {!editingUser && <>
        <TextInput accessibilityLabel="Contraseña" value={password} onChangeText={setPassword} secureTextEntry placeholder="Contraseña"/>
        <Text>Cliente: {clients.find(client=>client.client_id===targetClient)?.name??'Seleccionar'}</Text>
        {scopedClients.map(client=><Button key={client.client_id} title={client.name} disabled={busy||targetClient===client.client_id} onPress={()=>setTargetClient(client.client_id)}/>)}
        <Text>Rol: {roles.find(role=>role.id===targetRole)?.name??'Seleccionar'}</Text>
        {roles.map(role=><Button key={role.id} title={role.name} disabled={busy||targetRole===role.id} onPress={()=>setTargetRole(role.id)}/>)}
      </>}
      <Button title={editingUser?'Guardar correo':'Crear usuario'} disabled={busy||!email.trim()||(editingUser?!clientActionMatchesScope(clients,scope,editingUser.client_id):(!password||targetRole===null||!clientActionMatchesScope(clients,scope,targetClient)))} onPress={submitUser}/>
    </View>}
    {!loading && ready && clients.length===0 && <Text>No hay clientes disponibles.</Text>}
    {pending.map(module=><Button key={module} title={`${module} — pendiente`} disabled onPress={()=>{}}/>)}
  </ScrollView>;
}
