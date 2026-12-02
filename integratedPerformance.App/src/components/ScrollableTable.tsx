import { useEffect, useRef, useState, type ReactNode } from 'react';

// Wide tables get a horizontal scrollbar above them, kept in sync with the real (hidden) one below.
export function ScrollableTable({ children }: { children: ReactNode }) {
  const topRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [contentWidth, setContentWidth] = useState(0);
  const [overflowing, setOverflowing] = useState(false);

  useEffect(() => {
    const body = bodyRef.current;
    if (!body) return;
    const measure = () => {
      setContentWidth(body.scrollWidth);
      setOverflowing(body.scrollWidth > body.clientWidth);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(body);
    if (body.firstElementChild) observer.observe(body.firstElementChild);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div
        ref={topRef}
        className="overflow-x-auto"
        hidden={!overflowing}
        onScroll={(event) => {
          if (bodyRef.current) bodyRef.current.scrollLeft = event.currentTarget.scrollLeft;
        }}
      >
        <div style={{ width: contentWidth, height: 1 }} />
      </div>
      <div
        ref={bodyRef}
        className="overflow-x-auto"
        onScroll={(event) => {
          if (topRef.current) topRef.current.scrollLeft = event.currentTarget.scrollLeft;
        }}
      >
        {children}
      </div>
    </>
  );
}
