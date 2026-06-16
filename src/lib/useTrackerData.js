import { useEffect, useState, useCallback } from "react";

// Re-render components when tracker data changes (auto-save sync across pages).
export function useTrackerData(selector) {
  const get = useCallback(() => selector(), [selector]);
  const [value, setValue] = useState(get);

  useEffect(() => {
    const update = () => setValue(get());
    update();
    window.addEventListener("plt-data", update);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener("plt-data", update);
      window.removeEventListener("storage", update);
    };
  }, [get]);

  return value;
}
