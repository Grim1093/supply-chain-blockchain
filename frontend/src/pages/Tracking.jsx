import React from "react";
// 🔹 Import the upgraded component we built in Phase 1. 
// We use 'as TrackingComponent' so it doesn't collide with the page name.
import TrackingComponent from "../components/Tracking";

const Tracking = () => {
  React.useEffect(() => {
    console.log("📍 Tracking Route Wrapper Loaded");
  }, []);

  return (
    // 🔹 We remove the Tilt cards and extra sections here because our new 
    // TrackingComponent handles all its own layout, styling, and headers!
    <React.Fragment>
      <TrackingComponent />
    </React.Fragment>
  );
};

export default Tracking;