import {useRos} from "./RosContext.jsx";
import React, {useRef} from "react";
import * as Dropdown from "./Dropdown.jsx";

export function ConnectionDropdown(){
    const { connect, status } = useRos();
    const inputRef = useRef(null);

    const getStatusColor = () => {
        if (status === "Connected") return "green";
        if (status === "Error") return "orange";
        return "red";
    };

    const handleConnect = () => {
        const url = inputRef.current?.value;
        if (url) {
            connect(url);
        }
    };

    return (
        <div className="flex flex-row justify-evenly w-full h-full align-middle items-center">
            <Dropdown.Dropdown>
                <Dropdown.DropdownButton>
                    <div className={"text-center flex items-center justify-center"}>
                        Connection status: &nbsp; &nbsp;
                        <svg fill="none" viewBox="0 0 24 24" width={15} height={15}>
                            <circle r="5" cx="12" cy="12" fill={getStatusColor()}/>
                        </svg>
                        {status}
                    </div>
                </Dropdown.DropdownButton>
                <Dropdown.DropdownContent>
                    <Dropdown.DropdownList>
                        <Dropdown.DropdownItem>
                                <span className={"p-1"}>
                                     IP:
                                </span>
                            {/*value="ws://127.0.0.1:9090"*/}
                            <input ref={inputRef} onKeyUp={(e) => {e.key === 'Enter' && handleConnect()}} type="text" placeholder={"ws://robot-ip:9090"} className={"p-1"}/>
                            <button onClick={handleConnect} className={"bg-green-200 p-1"}>Connect</button>
                        </Dropdown.DropdownItem>
                    </Dropdown.DropdownList>
                </Dropdown.DropdownContent>
            </Dropdown.Dropdown>
        </div>
    );
}