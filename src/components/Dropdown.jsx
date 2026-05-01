import React from 'react';

const DropdownContext = React.createContext({
   open: false,
   setOpen: () => {},
});

export function Dropdown({ children, ...props }) {
    const [open, setOpen] = React.useState(false);
    const dropdownRef = React.useRef(null);

    React.useEffect(() => {
        function close(e){
            if(!dropdownRef.current.contains(e.target)){
                setOpen(false);
            }
        }

        if(open){
            window.addEventListener('click', close);
        }

        return function removeListener(){
            window.removeEventListener('click', close);
        }

    }, [open]);

    return (
        <DropdownContext.Provider value={{ open, setOpen }}>
            <div ref={dropdownRef} className="relative h-auto w-auto">{children}</div>
        </DropdownContext.Provider>
    )
}

export function DropdownContent({ children }) {
    const { open } = React.useContext(DropdownContext); // get the context

    return (
        <div className={`text-center rounded-2xl shadow-[7px_7px_0px_0px_#000000] border-5 absolute top-full z-20 left-[-20] mt-2.5 ml-15 border bg-white overflow-hidden my-1 overflow-y-auto ${ open ? "shadow-md" : "hidden"}`}>
            { children }
        </div>
    );
}

export function DropdownList({ children, ...props }) {
    const { setOpen } = React.useContext(DropdownContext);

    return (
        <ul className="divide-y divide-gray-200 text-gray-700" {...props}>
            { children }
        </ul>
    );
}

export function DropdownItem({ children, ...props }) {
    return (
        <li className={"flex flex-row justify-evenly"}>
           { children }
        </li>
    );
}

export function DropdownButton({ children }) {
    const { open, setOpen } = React.useContext(DropdownContext);

    function toggleOpen() {
        setOpen(!open);
    }

    return (
        <button onClick={toggleOpen} className="relative flex items-center">
            {children}
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" width={15} height={15}
                 strokeWidth={4} stroke="currentColor" className={`ml-2 ${open ? "rotate-180" : "rotate-0"}`}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5"/>
            </svg>
        </button>
    )
}