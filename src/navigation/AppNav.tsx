import AuthStack from './AuthStack';
import { NavigationContainer } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import { LoadIndicator } from '../components';
import AdminNav from './AdminNav';
import StudentDrawer from './StudentDrawer';
import UserAdminNav from './UserAdminNav';
import { useEffect, useMemo, useState } from 'react';
import NetInfo from '@react-native-community/netinfo';
import NoSignalScreen from '../screens/public/NoSignalScreen';
import { Button, Text, View } from 'react-native';
import { navigationForRole } from './navigationRole';
import axios from 'axios';
import { API_BASE_URL } from '../utils/Endpoints';
import { createSuperAdminService } from '../services/superAdmin.service';
import { isGlobalIdentity, isVerifiedGlobalSession } from './superAdminAccess';
import SuperAdminNav from './SuperAdminNav';

export default function AppNav() {
    const { userToken, isLoading, userInfo, onLogout } = useAuth();
    const [isConnected, setIsConnected] = useState<boolean | null>(true);
    const [verifiedIdentity, setVerifiedIdentity] = useState<{token:string;id:number}|null>(null);
    const [checkingToken, setCheckingToken] = useState<string|null>(null);
    const id = typeof userInfo === 'object' && userInfo !== null ? userInfo.id : undefined;
    const role = navigationForRole(typeof userInfo === 'object' && userInfo !== null ? userInfo.role : undefined);
    const service = useMemo(() => createSuperAdminService(async request => {
        const response = await axios.request({url:`${API_BASE_URL}${request.path}`,method:request.method,headers:request.headers,data:request.body,signal:request.signal,validateStatus:()=>true});
        return {status:response.status,data:response.data};
    }, () => userToken ?? null), [userToken]);

    useEffect(() => {
        if (!userToken || role !== 'unverified' || !Number.isSafeInteger(id) || !id || id <= 0) { setVerifiedIdentity(null); setCheckingToken(null); return; }
        const controller = new AbortController();
        setVerifiedIdentity(null); setCheckingToken(userToken);
        service.getIdentity(controller.signal).then(identity => {
            if (!controller.signal.aborted) { setVerifiedIdentity(isGlobalIdentity(identity,id) ? {token:userToken,id} : null); setCheckingToken(null); }
        }).catch(() => { if (!controller.signal.aborted) { setVerifiedIdentity(null); setCheckingToken(null); } });
        return () => controller.abort();
    }, [userToken, role, id, service]);

    useEffect(() => {
        const unsubscribe = NetInfo.addEventListener(state => {
            setIsConnected(state.isConnected);
        });
        return () => {
            unsubscribe();
        };
    }, []);

    if (!isConnected) {
        return (
            <NoSignalScreen />
        );
    }

    if (isLoading) {
        return <LoadIndicator animating size='large' />;
    }

    let drawerComponent;

    if (userToken !== null) {
            drawerComponent = role === 'admin' ? <AdminNav /> : role === 'useradmin' ? <UserAdminNav /> : role === 'student' ? <StudentDrawer /> : checkingToken === userToken ? <LoadIndicator animating size='large' /> : verifiedIdentity !== null && isVerifiedGlobalSession(verifiedIdentity,userToken,id) ? <SuperAdminNav service={service} authenticatedUserId={verifiedIdentity.id} /> : (
                <View><Text>No se pudo verificar la navegación para esta cuenta.</Text><Button title="Cerrar sesión" onPress={() => { void onLogout?.(); }} /></View>
            );
    } else {
        drawerComponent = <AuthStack />;
    }

    return (
        <NavigationContainer>
            {drawerComponent}
        </NavigationContainer>
    );
}
