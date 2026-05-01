import React, {useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import * as ROSLIB from 'roslib';
import { useRos } from "./RosContext.jsx";
import { useTopic } from "./RosComponent.jsx";
import * as THREE from "three";
import {useFrame} from "@react-three/fiber"
import { Line } from '@react-three/drei';
import {
    MathUtils
} from 'three';

export function Map3D(){
    const mapMsg = useTopic('/map', 'nav_msgs/msg/OccupancyGrid');
    const wallMeshRef = useRef(null);

    // obiect temporar pt. a genera harta
    const tempObject = useMemo(() => new THREE.Object3D(), []);

    const floorTexture = useMemo(() => {
        if (!mapMsg || !mapMsg.info || !mapMsg.data) return null;
        const { data, info } = mapMsg;
        const { width, height, resolution, origin } = info;

        const mapsize = width * height;

        const RGBAdata = new Uint8Array(mapsize * 4);

        for (let i = 0; i < mapsize; i++) {
            const val = data[i];
            const step = i*4;
            if (val === 0) { // liber
                RGBAdata[step] = 255;
                RGBAdata[step+1] = 255;
                RGBAdata[step+2] = 255;
                RGBAdata[step+3] = 255;
            } else if (val === 100) { // perete
                RGBAdata[step] = 45;
                RGBAdata[step+1] = 50;
                RGBAdata[step+2] = 80;
                RGBAdata[step+3] = 255;
            } else { // necunoscut
                RGBAdata[step] = 0;
                RGBAdata[step+1] = 0;
                RGBAdata[step+2] = 0;
                RGBAdata[step+3] = 0;
            }
        }

        const texture = new THREE.DataTexture(RGBAdata, width, height, THREE.RGBAFormat);
        texture.unpackAlignment = 1;
        texture.minFilter = THREE.NearestFilter;
        texture.magFilter = THREE.NearestFilter;
        texture.needsUpdate = true;

        return texture;
    }, [mapMsg]);

    // calculam unde se pozitioneaza peretii
    useLayoutEffect(() => {
        if(!mapMsg || !wallMeshRef.current) return;

        const { data, info } = mapMsg;
        const { width, height, resolution, origin } = info;

        let wallIdx = 0;

        for(let y = 0; y < height; y++) {
            for(let x = 0; x < width; x++) {
                const i = x + y * width;
                if(data[i] === 100)
                {
                    const X = x * resolution + origin.position.x;
                    // traducem coordonatele din sistemul folosit de ros in
                    // cel folosit de react three fiber
                    const Y = -(y * resolution + origin.position.y);

                    tempObject.position.set(X, 0.5, Y);
                    tempObject.updateMatrix();

                    wallMeshRef.current.setMatrixAt(wallIdx, tempObject.matrix);
                    wallIdx++;
                }

            }
        }
        wallMeshRef.current.count = wallIdx;
        wallMeshRef.current.instanceMatrix.needsUpdate = true;
        wallMeshRef.current.computeBoundingSphere(); // rezolva problema cu culling
    }, [mapMsg, tempObject]);

    if (!mapMsg) return null;

    const { width, height, resolution, origin } = mapMsg.info;
    const planeW = width * resolution;
    const planeH = height * resolution;

    return (
        // maxim 20000 cuburi
        <group>
            <instancedMesh ref={wallMeshRef} args={[null, null, 20000]}>
                <boxGeometry args={[resolution, 1, resolution]} />
                <meshStandardMaterial color="#3f4461" metalness={0.8} roughness={0.2} />
            </instancedMesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[origin.position.x + (planeW / 2), 0.005, -(origin.position.y + (planeH / 2))]} >
                <planeGeometry args={[planeW, planeH, 1]}/>
                <meshBasicMaterial
                    map={floorTexture}
                    transparent={true}
                    opacity = {1}
                    // side={THREE.DoubleSide}
                />
            </mesh>
        </group>
    );
}

export function RobotPositionTF({children, bufferRef}) {
    const tfMsg = useTopic('/tf', 'tf2_msgs/msg/TFMessage');
    const cube = useRef();
    const size = 0.25;

    useEffect(() => {
        if (!tfMsg || !cube.current) return;

        const robotTransform = tfMsg.transforms.find(
            (t) => t.child_frame_id === 'base_link' || t.child_frame_id === 'base_footprint'
        );

        if (robotTransform) {
            const { translation, rotation } = robotTransform.transform;
            const { stamp } = robotTransform.header;

            const time = stamp.sec + (stamp.nanosec * 1e-9);

            cube.current.position.set(translation.x, 0.125, -translation.y);
            cube.current.quaternion.set(rotation.x, rotation.z, -rotation.y, rotation.w);

            if (bufferRef) {
                bufferRef.current.push({
                    time: time,
                    matrix: cube.current.matrix.clone()
                });

                if (bufferRef.current.length > 50) {
                    bufferRef.current.shift();
                }
            }
        }
    }, [bufferRef, tfMsg]);
    if(!tfMsg) return null;
    return (
        <mesh ref={cube}>
            <boxGeometry args={[size, size, size]}/>
            <meshStandardMaterial
                color="#0000ff"
                emissive="#330033"
                roughness={0.4}
                metalness={0.7}
            />
            {children}
        </mesh>
    );
}

export function NavGoal() {
    const cube = useRef();

    const msg = useTopic('/goal_pose', 'geometry_msgs/msg/PoseStamped');

    useFrame(()=>{
        if(!msg) return;
        const pos = msg.pose.position;
        const rotation = msg.pose.orientation;

        cube.current.position.x = pos.x;
        cube.current.position.z = -pos.y;
        cube.current.position.y = 0.25/2+0.006;
        cube.current.position.set(pos.x, 0.125, -pos.y);
        cube.current.quaternion.set(rotation.x, -rotation.y, rotation.z, rotation.w);
    });
    if (!msg) return null;

    return (
        <mesh ref={cube}>
            <boxGeometry args={[0.1, 0.1, 0.1]} />
            <meshStandardMaterial color={"green"}/>
        </mesh>
    );
}

export function Path() {
    const pathMsg = useTopic('/plan', 'nav_msgs/Path');

    const points = useMemo(() => {
        if (!pathMsg?.poses?.length) return [];
        return pathMsg.poses.map(p => [
            p.pose.position.x,
            0.006,
            -p.pose.position.y
        ]);
    }, [pathMsg]);

    if (points.length < 2) return null;

    return (
        <Line
            points={points}
            color="green"
            lineWidth={5}
        />
    );
}

export function LocalCostmap(){
    const costMsg = useTopic('/local_costmap/costmap', 'nav_msgs/msg/OccupancyGrid');
    const meshRef = useRef(null);

    const tempObject = useMemo(() => new THREE.Object3D(), []);

    function getColor(value) {
        const color = new THREE.Color();

        const lowCost  = new THREE.Color(0x0000FF); // albastru
        const midCost  = new THREE.Color(0x8B0000); // rosu inchis
        const highCost = new THREE.Color(0x00FFFF); // cyan

        if (value === 99) return highCost;
        if (value < 99){
            const pct = value / 99;
            return color.copy(lowCost).lerp(midCost, pct);
        }
    }

    useLayoutEffect(() => {
        if(!meshRef.current || !costMsg) return;
        const {data, info} = costMsg;
        const {resolution, width, height, origin} = info;

        let ids = 0;

        for(let y = 0; y < height; y++) {
            for(let x = 0; x < width; x++) {
                const i = x + y * width;
                if(data[i] > 0 && data[i] < 100)
                {
                    const h = data[i]/253;
                    const X = x * resolution + origin.position.x;

                    // traducem coordonatele din sistemul folosit de ros in
                    // cel folosit de react three fiber
                    const Y = -(y * resolution + origin.position.y);

                    tempObject.position.set(X, h/2 + 0.01, Y);
                    tempObject.scale.set(resolution, h, resolution);
                    tempObject.updateMatrix();

                    meshRef.current.setMatrixAt(ids, tempObject.matrix);
                    meshRef.current.setColorAt(ids, getColor(data[i]));
                    ids++;
                }

            }
        }
        meshRef.current.count = ids;
        meshRef.current.instanceMatrix.needsUpdate = true;
        meshRef.current.instanceColor.needsUpdate = true;
        meshRef.current.computeBoundingSphere(); // rezolva problema cu culling
    }, [costMsg, tempObject])

    if(!costMsg) return null;
    return (
        <instancedMesh ref={meshRef} args={[null, null, 200000]}>
            <boxGeometry/>
            <meshStandardMaterial metalness={0.1}
                                  roughness={0.9}
                                  transparent={true}
                                  alphaTest={0.5}
                                  opacity={0.6}
            />
        </instancedMesh>
    )
}

export function GlobalCostmap(){
    const costMsg = useTopic('/global_costmap/costmap', 'nav_msgs/msg/OccupancyGrid');

    const floorTexture = useMemo(() => {
        if (!costMsg || !costMsg.info || !costMsg.data) return null;
        const { data, info } = costMsg;
        const { width, height, resolution, origin } = info;

        const mapsize = width * height;

        const RGBAdata = new Uint8Array(mapsize * 4);
        const lowRGB  = { r: 68,  g: 1,   b: 84  }; // Deep Purple (from your previous Magma style)
        const midRGB  = { r: 139, g: 0,   b: 0   }; // Dark Red (0x8B0000)
        for (let i = 0; i < mapsize; i++) {
            const val = data[i];
            const step = i*4;
            if (val === 99) { // liber
                RGBAdata[step]     = 0;
                RGBAdata[step + 1] = 255;
                RGBAdata[step + 2] = 255;
                RGBAdata[step + 3] = 255;
            } else if (val < 99 && val > 20) { // perete
                const pct = (val - 20) / (98 - 20);
                RGBAdata[step]     = Math.round(lowRGB.r * (1 - pct) + midRGB.r * pct);
                RGBAdata[step + 1] = Math.round(lowRGB.g * (1 - pct) + midRGB.g * pct);
                RGBAdata[step + 2] = Math.round(lowRGB.b * (1 - pct) + midRGB.b * pct);
                RGBAdata[step + 3] = 255;
            } else { // necunoscut
                RGBAdata[step]   = 0;
                RGBAdata[step + 1] = 0;
                RGBAdata[step + 2] = 0;
                RGBAdata[step + 3] = 0;
            }
        }

        const texture = new THREE.DataTexture(RGBAdata, width, height, THREE.RGBAFormat);
        texture.unpackAlignment = 1;
        texture.minFilter = THREE.NearestFilter;
        texture.magFilter = THREE.NearestFilter;
        texture.needsUpdate = true;

        return texture;
    }, [costMsg]);

    if(!costMsg) return null;
    const { info } = costMsg;
    const { width, height, resolution, origin } = info;
    const planeW = width * resolution;
    const planeH = height * resolution;
    return (
        <mesh rotation={[-Math.PI / 2, 0, 0]}
              position={[origin.position.x + (planeW / 2), 0.007, -(origin.position.y + (planeH / 2))]}>
            <planeGeometry args={[planeW, planeH, 1]}/>
            <meshBasicMaterial
                map={floorTexture}
                transparent={true}
                opacity={1}
                // side={THREE.DoubleSide}
            />
        </mesh>
    )
}

export function Layer({isVisible, children}) {
    if (!isVisible) return null;
    return (
        <>{children}</>
    )
}

export function ScanSpheres({bufferRef}){
    const scanMsg = useTopic('/scan', 'sensor_msgs/msg/LaserScan');
    const meshRef = useRef(null);

    const tempObject = useMemo(() => new THREE.Object3D(), []);

    let size = 0.05;

    useLayoutEffect(() => {
        if(!meshRef.current || !scanMsg || !bufferRef || bufferRef.current.length === 0) return;

        const {angle_min, angle_max, angle_increment, range_min, range_max, ranges, intensities} = scanMsg;
        const evenColor  = new THREE.Color(0xFC6B88);
        const oddColor = new THREE.Color(0X9A0724);
        let ids = 0;
        let angle = angle_min;

        if(!meshRef.current || !scanMsg || !bufferRef || bufferRef.current.length === 0) return;

        const { stamp } = scanMsg.header;
        const scanTime = stamp.sec + (stamp.nanosec * 1e-9);

        let bestMatrix = bufferRef.current[bufferRef.current.length - 1].matrix;
        let minTimeDiff = Infinity;

        for (const entry of bufferRef.current) {
            const diff = Math.abs(entry.time - scanTime);
            if (diff < minTimeDiff) {
                minTimeDiff = diff;
                bestMatrix = entry.matrix;
            }
        }
        console.log("min time diff: ", minTimeDiff);
        for (let i=0; i <= ranges.length; ++i)
        {
            if(ranges[i] > range_min && ranges[i] < range_max)
            {
                const currentAngle = angle_min + (i * angle_increment);
                const x = ranges[i] * Math.cos(currentAngle);
                const y = -(ranges[i] * Math.sin(currentAngle));

                tempObject.position.set(x, 0, y);
                tempObject.quaternion.identity();
                tempObject.scale.set(1, 1, 1);
                tempObject.updateMatrix();

                tempObject.matrix.premultiply(bestMatrix);

                meshRef.current.setMatrixAt(ids, tempObject.matrix);
                
                if(i%2)
                {
                    meshRef.current.setColorAt(ids, oddColor);
                }
                else {
                    meshRef.current.setColorAt(ids, evenColor);
                }

                angle += angle_increment;
                if(angle > angle_max){
                    angle = angle_max;
                }
                ids++;
            }
        }

        meshRef.current.count = ids;
        meshRef.current.instanceMatrix.needsUpdate = true;
        meshRef.current.instanceColor.needsUpdate = true;
        //meshRef.current.quaternion.copy() // nu se rotesc o data cu parintele
        meshRef.current.computeBoundingSphere(); // rezolva problema cu culling

    }, [bufferRef, scanMsg, tempObject])

    if(!scanMsg) return null;
    return (
        <instancedMesh ref={meshRef} args={[null, null, 2000] }>
            <sphereGeometry args={[size, 5, 5]}/>
            <meshStandardMaterial metalness={0.1}
                                  roughness={0.9}
                                  // transparent={true}
                                  // alphaTest={0.5}
                                  // opacity={0.6}
                                  color={"red"}
            />
        </instancedMesh>
    )
}