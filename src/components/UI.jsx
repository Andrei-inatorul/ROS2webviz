import {TopNav, Menus} from "./TopNav.jsx";
import SideMenu from "./SideMenu.jsx";

export function UI({ onActivateGoal, isGoalMode }){
    return (
        <>
            <Menus onActivateGoal={onActivateGoal} isGoalMode={isGoalMode}/>
            <SideMenu />
        </>
    )
}