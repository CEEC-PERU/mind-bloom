import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Button, ScrollView, Text, View } from 'react-native';
import CustomSearcher from '../components/CustomSearcher';
import { filterUsers, RoleFilter, selectScoped, Snapshot } from './superAdminScope';
import { createLatestRequestGate } from './latestRequest';
import SuperAdminPanel from './SuperAdminPanel';
import {createSuperAdminService} from '../services/superAdmin.service';

// Unmounted fixture-only prototype. The caller must supply an adapter; this
// component neither authenticates users nor grants access to any backend.
export type FixtureAdapter = { readonly mode: 'fixture'; load: (signal: AbortSignal) => Promise<Snapshot> };
type Props = { readonly adapter: FixtureAdapter };

const futureModules = ['Campañas', 'Cursos', 'Módulos', 'Evaluaciones', 'PreQuiz y Quiz', 'Flashcards', 'Diccionario', 'Rankings', 'Reportes', 'Sesiones', 'Requerimientos', 'Auditoría'];

export function FixtureSuperAdminNav({ adapter }: Props) {
  const [scope, setScope] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const generation = useRef(createLatestRequestGate());
  const onSearch = useCallback((value: string) => setSearch(value), []);

  useEffect(() => {
    const controller = new AbortController();
    const isCurrent = generation.current.begin();
    setSnapshot(null); setLoading(true); setFailed(false);
    adapter.load(controller.signal).then(data => {
      if (!controller.signal.aborted && isCurrent()) { setSnapshot(data); setLoading(false); }
    }).catch(() => {
      if (!controller.signal.aborted && isCurrent()) { setFailed(true); setLoading(false); }
    });
    return () => controller.abort();
  }, [adapter, scope]);

  const select = (client: number | null) => { generation.current.invalidate(); setSnapshot(null); setLoading(true); setScope(client); };
  const clients = snapshot?.clients ?? [];
  const scoped = selectScoped(snapshot ?? { clients: [], users: [] }, scope);
  const users = scoped.users;
  const query = search.trim().toLowerCase();
  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 10 }}>
      <Text accessibilityRole="header">Superadministración — prototipo con datos de prueba</Text>
      <Text>Sin conexión a servicios. Este selector no concede permisos.</Text>
      <Text>Contexto: {scope === null ? 'Todas las empresas' : clients.find(client => client.id === scope)?.name ?? 'Empresa seleccionada'}</Text>
      <Button title="Todas las empresas" onPress={() => select(null)} disabled={scope === null} />
      {clients.map(client => <Button key={client.id} title={client.name} onPress={() => select(client.id)} disabled={scope === client.id} />)}
      {loading && <ActivityIndicator accessibilityLabel="Cargando datos de prueba" />}
      {failed && <Text>No se pudieron cargar los datos de prueba.</Text>}
      {snapshot && <View>
        <Text>Clientes: {scoped.clients.length}</Text>
        <Text>Usuarios: {users.length}</Text>
        <Text>Administradores: {users.filter(user => user.role === 'admin').length}</Text>
        <Text>Useradmin: {users.filter(user => user.role === 'useradmin').length}</Text>
        <Text>Estudiantes: {users.filter(user => user.role === 'student').length}</Text>
        <Text>Bloqueados: {users.filter(user => user.blocked).length}</Text>
        <CustomSearcher onSearch={onSearch} />
        <Text>Clientes</Text>
        {clients.filter(client => (scope === null || client.id === scope) && client.name.toLowerCase().includes(query)).map(client => <Text key={client.id}>{client.name}</Text>)}
        <Text>Usuarios</Text>
        {(['all', 'student', 'admin', 'useradmin'] as RoleFilter[]).map(role => <Button key={role} title={role === 'all' ? 'Todos los roles' : role} onPress={() => setRoleFilter(role)} disabled={roleFilter === role} />)}
        {filterUsers(users, roleFilter, query).map(user => <Text key={user.id}>{user.email} — {user.role}</Text>)}
      </View>}
      <Text>Crear, editar y bloquear: pendiente de integración segura.</Text>
      {futureModules.map(module => <Button key={module} title={`${module} — pendiente`} disabled onPress={() => {}} />)}
    </ScrollView>
  );
}

// Caller supplies the verified identity and authenticated transport. The
// backend remains responsible for authorization on every request.
export default function SuperAdminNav({service,authenticatedUserId}:{service:ReturnType<typeof createSuperAdminService>;authenticatedUserId:number}) {
  return <SuperAdminPanel service={service} authenticatedUserId={authenticatedUserId}/>;
}
