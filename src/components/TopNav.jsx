import * as Dropdown from "./Dropdown.jsx"
import { useRos } from "./RosContext.jsx";
import React, {useEffect, useMemo, useRef, useState} from "react";
import * as ROSLIB from "roslib";
import {useFrame, useThree} from "@react-three/fiber";
import * as THREE from "three";
import {useTopic} from "./RosComponent.jsx";

export function TopNav({ activeMenu, onToggle }){
    const ros = useRos();
    if(!ros.ros){
        return (
            <div className="fixed max-h-[10vh] w-[100vw] flex flex-row z-10 justify-center p-3">
                <nav className="space-mono-regular w-[30%] h-[100%] bg-light rounded-2xl
            shadow-[7px_7px_0px_0px_#000000] border-5 flex flex-row justify-evenly">
                    Waiting for a connection...
                </nav>
            </div>
        );
    }
    return (
        <div className="fixed max-h-[10vh] w-[100vw] flex flex-row z-10 justify-center p-3">
            <nav className="space-mono-regular w-[30%] h-[100%] bg-light rounded-2xl
            shadow-[7px_7px_0px_0px_#000000] border-5 flex flex-row justify-evenly">
                <button className={"w-fit h-fit p-0 border-none"}>
                    <img src="svgs/route.svg" alt="nav"
                         className={"bg-light-darker rounded-xl p-1 hover:bg-gray-300 transition-all duration-300"}
                         onClick={() => onToggle('nav')}
                    />
                </button>
                <button className={"w-fit h-fit p-0 border-none"}>
                    <img src="svgs/route.svg" alt="nav"
                         className={"bg-light-darker rounded-xl p-1 hover:bg-gray-300 transition-all duration-300"}
                         onClick={() => onToggle('nav')}
                    />
                </button>
                <button className={"w-fit h-fit p-0 border-none"}>
                    <img src="svgs/route.svg" alt="nav"
                         className={"bg-light-darker rounded-xl p-1 hover:bg-gray-300 transition-all duration-300"}
                         onClick={() => onToggle('nav')}
                    />
                </button>
            </nav>
        </div>

    );
}

export function Menus({onActivateGoal, isGoalMode}) {
    const [openMenu, setOpenMenu] = useState(null);
    const toggleMenu = (menuName) => {
        setOpenMenu(prev => (prev === menuName ? null : menuName)); // inchidem meniul daca e deja deschis
    };
    return (
        <>
            <TopNav activeMenu={openMenu} onToggle={toggleMenu}/>
            <Menu activeMenu={openMenu} close={() => setOpenMenu(null)} onActivateGoal={onActivateGoal} isGoalMode={isGoalMode}/>
        </>
    );
}

export function Menu({ activeMenu, close, onActivateGoal, isGoalMode}){
    if (!activeMenu) return null;

    switch (activeMenu) {
        case 'nav':
            return <Navigation onActivateGoal={onActivateGoal} isGoalMode={isGoalMode}/>;
        default:
            return null;
    }

}

export function Navigation({onActivateGoal, isGoalMode}){
    const feedbackMsg = useTopic(
        "/navigate_to_pose/_action/feedback",
        "nav2_msgs/action/NavigateToPose_FeedbackMessage"
    )

    return (
        <div className={`space-mono-regular
            w-[30vw] h-[50vh] absolute z-10 top-20 right-10 bg-light
            transition-all ease-in-out duration-500 rounded-2xl
            shadow-[7px_7px_0px_0px_#000000] border-5 p-5
           `
        }>
            <h1 className={"space-mono-bold underline decoration-3"}>
                Navigation Info
            </h1>
            {feedbackMsg ? (
                <ul>
                    <li>Distance Remaining: {feedbackMsg.feedback.distance_remaining.toFixed(2)}m</li>
                    <li>Time Elapsed: {feedbackMsg.feedback.navigation_time.sec}s</li>
                    <li>ETA: {feedbackMsg.feedback.estimated_time_remaining.sec}s</li>
                    <li>Current Pose X: {feedbackMsg.feedback.current_pose.pose.position.x.toFixed(2)}</li>
                    <li>Current Pose Y: {feedbackMsg.feedback.current_pose.pose.position.y.toFixed(2)}</li>
                </ul>
            ) : (
                <p>Waiting for active goal...</p>
            )}
            <button
                onClick={()=>{onActivateGoal(); console.log(isGoalMode)}}
                className={isGoalMode ? "btn-active" : "btn-idle"}
                style={{
                    backgroundColor: isGoalMode ? '#FF69B4' : '#4A5568',
                    color: 'white',
                    padding: '8px 16px',
                    borderRadius: '4px',
                    border: 'none',
                    cursor: 'pointer'
                }}
            >
                {isGoalMode ? "Select Point on Map..." : "Set Goal Pose"}
            </button>
        </div>
    );
}

export function MouseFollower({active, onFinished}) {
    const cube = useRef(null);
    const [targetPoint, setTargetPoint] = useState(new THREE.Vector3(0, 0, 0));
    const [angle, setAngle] = useState(0);
    const [visible, setVisible] = useState(false);
    const ros = useRos();

    const sendNavigationGoal = () => {
        if (!ros.ros) return;

        const quaternion = new THREE.Quaternion();
        quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), angle);

        const goalTopic = new ROSLIB.Topic({
            ros: ros.ros,
            name: '/goal_pose',
            messageType: 'geometry_msgs/PoseStamped'
        });

        goalTopic.advertise();
        goalTopic.publish({
            header: {
                frame_id: 'map',
                stamp: { sec: 0, nanosec: 0 }
            },
            pose: {
                position: { x: targetPoint.x, y: -targetPoint.z, z: 0 },
                orientation: {
                    x: quaternion.x,
                    y: quaternion.y,
                    z: quaternion.z,
                    w: quaternion.w
                }
            }
        });
        goalTopic.unadvertise();
        console.log("Goal sent:", targetPoint);
    };

    const handleCancel = (e) => {
        e.nativeEvent.preventDefault();
        setVisible(false);
        onFinished();
    };

    const handleClick = () => {
        if (!active) return;
        if (visible) {
            sendNavigationGoal();
            setVisible(false);
        } else {
            setVisible(true);
        }
    };

    return (
        <>
            <mesh
                rotation={[-Math.PI / 2, 0, 0]}
                onPointerMove={(e) => {
                    if(!active)return;
                    if (visible) {
                        const dx = e.point.x - targetPoint.x;
                        const dz = e.point.z - targetPoint.z;
                        setAngle(Math.atan2(dx, dz));
                    } else {
                        setTargetPoint(e.point);
                    }
                }}
                onClick={handleClick}
                onContextMenu={handleCancel}
            >
                <planeGeometry args={[100, 100]} />
                <meshBasicMaterial transparent opacity={0} />
            </mesh>

            <mesh
                ref={cube}
                position={[targetPoint.x, 0.25, targetPoint.z]}
                rotation={[0, angle, 0]}
                visible={visible}
            >
                <boxGeometry args={[0.5, 0.5, 0.5]} />
                <meshNormalMaterial color={"pink"} />
            </mesh>
        </>
    );
}

//
// export default TopNav;