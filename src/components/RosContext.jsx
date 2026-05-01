import React, {createContext, useContext, useState, useCallback, useMemo} from "react";
import * as ROSLIB from 'roslib';

const RosContext = createContext(null);

export function RosContextProvider({ children }) {
    const [ros, setRos] = useState(null);
    const [status, setStatus] = useState('Disconnected');

    const connect = useCallback((url) => {
            if(ros){            // daca suntem deja conectati undeva ne deconectam
                ros.close();
            }
            const rosInstance = new ROSLIB.Ros({url});

            rosInstance.on('connection', () => {
                setStatus('Connected');
                setRos(rosInstance);
            });

            rosInstance.on('error', () => setStatus('Error'));

            rosInstance.on('close', () => {
                setStatus('Disconnected');
                setRos(null);
            });
    }, [ros]);

    const value = useMemo(() => ({
        ros,
        connect,
        status
    }), [ros, status, connect]);

    return (
        <RosContext.Provider value={value}>
            {children}
        </RosContext.Provider>
    )
}

export const useRos = () => useContext(RosContext);