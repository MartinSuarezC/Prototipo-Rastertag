"use client";

import { useId } from "react";
import styles from "./AppPrototype.module.css";
import { PrototypeNavigation, panelId, tabId } from "./PrototypeNavigation";
import { farm } from "./appPrototype.data";
import { useAppPrototype } from "./useAppPrototype";
import { HerdMonitoring } from "./herd/HerdMonitoring";
import { AnimalActivity } from "./activity/AnimalActivity";
import { VirtualFence } from "./virtual-fence/VirtualFence";
import { RasterMark } from "@/components/icons";

export function AppPrototype() {
  const app = useAppPrototype();
  const idBase = useId().replace(/:/g, "");

  return (
    <div className={styles.app}>
      <header className={styles.head}>
        <div className={styles.brand} aria-label="RasterTag">
          <RasterMark className={styles.brandMark} />
          <span>RASTER<span className={styles.brandTag}>TAG</span></span>
        </div>
        <div className={styles.farm}>
          <span>Establecimiento</span>
          <h1>{farm.name}</h1>
        </div>
        <PrototypeNavigation active={app.tab} onChange={app.setTab} idBase={idBase} />
      </header>

      <div
        className={styles.content}
        role="tabpanel"
        id={panelId(idBase, app.tab)}
        aria-labelledby={tabId(idBase, app.tab)}
        tabIndex={-1}
      >
        {app.tab === "herd" && <HerdMonitoring app={app} />}
        {app.tab === "activity" && <AnimalActivity app={app} />}
        {app.tab === "fence" && <VirtualFence app={app} />}
      </div>
    </div>
  );
}
