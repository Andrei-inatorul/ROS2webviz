import './App.css'
import {Canvas} from "@react-three/fiber";
import * as THREE from "three";

import {RosContextProvider} from "./components/RosContext.jsx";
import {Menus, MouseFollower} from "./components/TopNav.jsx";
import {OrbitControls} from '@react-three/drei/native'
import * as ROSL from "./components/RosListeners.jsx"
import {useRef, useState} from "react";
import { Stats } from '@react-three/drei'
import SideMenu from "./components/SideMenu.jsx"

import {
    Map3D,
    Layer,
    NavGoal,
    Path,
    RobotPositionTF,
    LocalCostmap,
    GlobalCostmap, ScanSpheres
} from "./components/RosListeners.jsx"
import {UI} from "./components/UI.jsx"

const CAMERA = { position: [0, 3, 0] }
const MOUSE_BUTTONS = {
    LEFT: THREE.MOUSE.ROTATE,
    MIDDLE: THREE.MOUSE.PAN,
    RIGHT: THREE.MOUSE.ROTATE
}

function App() {
    const [isGoalMode, setIsGoalMode] = useState(false);
    const tfBufferRef = useRef([]);
    return (
    <>
        <RosContextProvider>
            {/*<TopNav />*/}
            {/*<Menus />*/}
            {/*<SideMenu />*/}
            <UI isGoalMode={isGoalMode}

                onActivateGoal={() => setIsGoalMode(true)}/>
            <div className="relative w-screen h-screen" style={{background: '#2D3359'}}>
                <Canvas
                    camera={CAMERA}
                    style={{position: 'absolute', top: 0, left: 0, width: '100%', height: '100%'}}
                    gl={{ antialias: true, powerPreference: "high-performance" }}
                    fallback={<div>Sorry no WebGL supported!</div>}
                >
                    <fogExp2 attach="fog" color="#2D3359" density={0.07}/>
                    <MouseFollower active={isGoalMode}
                                   onFinished={() => setIsGoalMode(false)}/>
                    <OrbitControls mouseButtons={MOUSE_BUTTONS} enableZoom={true}
                                   zoomSpeed={2}
                                   panSpeed={2}
                                   rotateSpeed={0.5}
                                   damping={false}/>
                    {/*<color attach="background" args={['#2D3359']}/>*/}
                    <RobotPositionTF bufferRef={tfBufferRef}/>


                    <directionalLight position={[2, 5, 1]} intensity={5}/>
                    <ambientLight intensity={3}/>
                    <NavGoal/>
                    <Map3D/>
                    <Path/>
                    <LocalCostmap/>
                    <GlobalCostmap/>
                    <ScanSpheres bufferRef={tfBufferRef}/>
                    <Layer isVisible={false}>

                    </Layer>

                    <Stats className="!top-auto !left-auto !bottom-0 !right-0"/>
                    <gridHelper args={[200, 200, '#a6a5a5', '#E4EAF6']}/>
                </Canvas>
            </div>
        </RosContextProvider>
    </>
)
}

export default App
