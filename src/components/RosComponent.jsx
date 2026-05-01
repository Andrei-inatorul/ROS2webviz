import React, { useEffect, useState } from 'react';
import * as ROSLIB from 'roslib';
import { useRos } from "./RosContext.jsx";

export function RosTopicList(){
    const {ros, status} = useRos();
    const [topics, setTopics] = useState([]);

    const fetchTopics = () => {
        if (ros && status === "Connected") {
            ros.getTopics((result) => {
                const combined = result.topics.map((name, index) => ({
                    name,
                    type: result.types[index]
                }));
                setTopics(combined);
            });
        }
    }

    useEffect(() => {
        fetchTopics();
    }, [ros, status]);

    if (status !== "Connected") {
        return (
            <div className="z-10 p-4 bg-light rounded text-black ">
                <p>No connection to ROS bridge.</p>
            </div>
        );
    }
    return (
        <div className="z-10 w-full max-h-[50vh] flex flex-col bg-light text-gri border border-white/20 overflow-y-scroll pb-[10%]">
            <div className="p-4 border-b flex justify-between items-center bg-white/5">
                <h3 className="font-bold text-lg">Topic List</h3>
                <button onClick={fetchTopics} className="text-xs bg-bp-dark hover:bg-bp-medium px-2 py-1 text-bp-light hover:text-bp-darker transition-colors">
                    Refresh
                </button>
            </div>

            <div className="p-2 space-y-1 space-mono-regular">
                {topics.length === 0 && <p className="text-gray-400 text-sm p-2">Scanning...</p>}
                {topics.map((topic, index) => (
                    <div key={index} className="p-2 hover:bg-white group bg-white/35 hover:border-black/5 border-t-2 border-gri">
                        <div className="text-sm font-bold font-sans text-bp-darker truncate">
                            {topic.name}
                        </div>
                        <div className="text-[13px] text-bp-darker italic flex-row flex justify-between shadow">
                            <img src="svgs/arrow.svg" alt="arrow" className="rotate-270 h-5"/>
                            <div>{topic.type}</div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

export function useTopic(topicName, messageType){
    const { ros } = useRos();
    const [message, setMessage] = useState(null);

    useEffect(() => {
        if (!ros || !ros.isConnected || !topicName) return;

        const listener = new ROSLIB.Topic({
            ros: ros,
            name: topicName,
            messageType: messageType
        });

        listener.subscribe((msg) => setMessage(msg));

        return () => listener.unsubscribe();
    }, [ros, topicName, messageType]);

    return message;
}