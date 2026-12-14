"use client";

import { useDevTools } from "../lib/use-dev-tools";
import { WrenchIcon } from "./Icons";
import DevPanel from "./DevPanel";

/** Local-only data editor. Loaded solely by `next dev`; never part of the production bundle. */
export default function DevTools() {
  const devTools = useDevTools();

  return (
    <>
      {devTools.isDevMode && !devTools.showDevPanel && (
        <button
          type="button"
          onClick={() => devTools.setShowDevPanel(true)}
          className="dev-fab"
        >
          <WrenchIcon /> Dev Tools
        </button>
      )}

      {devTools.showDevPanel && (
        <DevPanel
          country={devTools.devCountry}
          setCountry={devTools.setDevCountry}
          dataType={devTools.devDataType}
          setDataType={devTools.setDevDataType}
          devJson={devTools.devJson}
          setDevJson={devTools.setDevJson}
          devStatus={devTools.devStatus}
          onMerge={devTools.handleMergeSubmit}
          onClose={() => devTools.setShowDevPanel(false)}
        />
      )}
    </>
  );
}
