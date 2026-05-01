import React, {useEffect, useRef, useState} from 'react';
import {RosTopicList} from "./RosComponent.jsx";
import {ConnectionDropdown} from "./ConnectionDropdown.jsx";
import {useRos} from "./RosContext.jsx";


function SideMenu(){
    const {ros, status} = useRos();
    if(status !== "Connected"){
        return (
            <div
                className={"space-mono-regular absolute top-3 left-3 w-[25%] max-h-[95vh] z-10 flex-col flex justify-top gap-10"}>
                <div className={"h-10 w-full bg-light rounded-2xl shadow-[7px_7px_0px_0px_#000000] border-5"}>
                    <ConnectionDropdown/>
                </div>
                <div className="z-10 p-4 bg-light rounded text-black rounded-2xl shadow-[7px_7px_0px_0px_#000000] border-5">
                    <p>No connection to ROS bridge.</p>
                </div>
            </div>
        );
    }
    return (
        <div
            className={"space-mono-regular absolute top-3 left-3 w-[25%] h-[95vh] z-10 flex-col flex justify-between bg-light bg-transparent"}>
                <div className={"h-10 w-full bg-light rounded-2xl shadow-[7px_7px_0px_0px_#000000] border-5"}>
                    <ConnectionDropdown/>
                </div>
                <div className={"h-[50%] flex flex-col justify-evenly gap-2"}>
                    <div
                        className={"rounded-2xl bg-light p-1 max-h-[90%] min-h-[90%] shadow-[7px_7px_0px_0px_#000000] border-5"}>
                        <h1>Layers: TBD</h1>
                        <hr/>
                    </div>
                </div>
                <div
                    className={"rounded-2xl overflow-clip shadow-[7px_7px_0px_0px_#000000] border-5 flex flex-col justify-start"}>
                    <RosTopicList/>
                </div>

            </div>
            );
            }

            export default SideMenu;