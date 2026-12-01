import { FluentProvider, teamsDarkTheme } from "@fluentui/react-components";
import { useEffect, useState } from "react";
import "./App.css";
import Autoplay from "./Autoplay";
import type IimageSrc from "./IimageSrc";
import { startSlideUpdates } from "./slides";

function App() {
  const [started, setStarted] = useState(false);
  const [inTime, setInTime] = useState(false);
  const [slides, setSlides] = useState<IimageSrc[]>([]);

  useEffect(() => startSlideUpdates(setSlides), []);

  useEffect(() => {
    if (!started) {
      // eslint-disable-next-line @eslint-react/set-state-in-effect
      setStarted(true);
      console.debug("Starting timer");
      const timeout = setInterval(() => {
        const day = new Date().getDay();
        if (day > 0 && day < 6) {
          const hour = new Date().getHours();
          setInTime(hour > 8 && hour < 19);
        } else setInTime(false);
      }, 1000);
      return () => {
        clearInterval(timeout);
      };
    }
    // eslint-disable-next-line @eslint-react/exhaustive-deps
  }, []);

  return (
    <div className="App">
      <FluentProvider theme={teamsDarkTheme}>
        {inTime && <Autoplay slides={slides} />}
        {!inTime && <div className="black"></div>}
      </FluentProvider>
    </div>
  );
}

export default App;
