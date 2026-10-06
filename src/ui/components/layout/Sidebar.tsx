import { NavLink } from "react-router-dom";
import { useAppContainer } from "@/di/AppContainerProvider";
import { useUiState } from "@/viewmodel/base/useViewModel";
import { ROLE_LABELS, initialsOf } from "@/data/model/domain/User";
import { Icon } from "../common/Icon";
import { MAIN_NAV, Destinations } from "../../navigation/Destinations";
import { useHouseViewModel } from "./HouseViewModelContext";
import { HouseModeToggle } from "./HouseModeToggle";
import { ConnectionIndicator } from "./ConnectionIndicator";

export function Sidebar() {
  const { sessionViewModel } = useAppContainer();
  const session = useUiState(sessionViewModel);
  const houseViewModel = useHouseViewModel();
  const house = useUiState(houseViewModel);
  const user = session.user;

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark">
          <Icon name="home" size={18} />
        </div>
        <div>
          <div className="brand-name">APP</div>
          <div className="brand-sub">{house.status?.address ?? " "}</div>
        </div>
      </div>

      <HouseModeToggle />

      <nav className="nav" aria-label="Main">
        {MAIN_NAV.map((entry) => (
          <NavLink
            key={entry.path}
            to={entry.path}
            end={entry.path === Destinations.DASHBOARD}
            className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}
          >
            <Icon name={entry.icon} size={18} />
            <span>{entry.label}</span>
            {entry.path === Destinations.ALERTS && house.openAlertCount > 0 && (
              <span className="badge" aria-label={`${house.openAlertCount} open alerts`}>
                {house.openAlertCount}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      <ConnectionIndicator connection={house.connection} />

      {user && (
        <div className="sidebar-foot">
          <div className="avatar">{initialsOf(user.name)}</div>
          <div className="who">
            <span className="name">{user.name}</span>
            <span className="role">{ROLE_LABELS[user.role]}</span>
          </div>
          <button type="button" className="icon-only" onClick={() => void sessionViewModel.logout()} aria-label="Sign out" title="Sign out">
            <Icon name="logout" />
          </button>
        </div>
      )}
    </aside>
  );
}
