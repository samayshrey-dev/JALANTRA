import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { HugeiconsIcon } from '@hugeicons/react';

export default function BranchedMenu({
  items = [],
  defaultOpen = [0],
  defaultActive = null,
  activeValue,
  onSelect,
  color = '#F5F8FF',
  accentColor = '#28D7FF',
  lineColor = '#24466D',
  width = 240,
  rowHeight = 36,
  indent = 40,
  trunk = 14,
  radius = 10,
  lineWidth = 1.5,
  fontSize = 14,
  drawDuration = 400,
  foldDuration = 300,
  className = '',
}) {
  const menuId = useId();
  const [openGroups, setOpenGroups] = useState(() => new Set(defaultOpen));
  const [internalActive, setInternalActive] = useState(defaultActive);
  const itemRefs = useRef([]);

  const currentActive = activeValue !== undefined ? activeValue : internalActive;

  // Automatically expand the group containing the active route
  useEffect(() => {
    if (!currentActive) return;
    const idx = items.findIndex((group) =>
      group.children?.some((child) => child.value === currentActive)
    );
    if (idx >= 0) {
      setOpenGroups((prev) => {
        if (prev.has(idx)) return prev;
        const next = new Set(prev);
        next.add(idx);
        return next;
      });
    }
  }, [currentActive, items]);

  const toggleGroup = (index) => {
    setOpenGroups((prev) => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  };

  const handleSelect = (child) => {
    if (activeValue === undefined) {
      setInternalActive(child.value);
    }
    onSelect?.(child.value, child);
  };

  const flatVisibleControls = useMemo(() => {
    const list = [];
    items.forEach((group, gIdx) => {
      list.push({ type: 'group', gIdx });
      if (openGroups.has(gIdx)) {
        (group.children || []).forEach((child, cIdx) => {
          list.push({ type: 'child', gIdx, cIdx, child });
        });
      }
    });
    return list;
  }, [items, openGroups]);

  const handleKeyDown = (e, keyId) => {
    const idx = flatVisibleControls.findIndex((entry) =>
      entry.type === 'group'
        ? `g-${entry.gIdx}` === keyId
        : `c-${entry.gIdx}-${entry.cIdx}` === keyId
    );
    if (idx < 0) return;

    let targetIdx = null;
    if (e.key === 'ArrowDown') {
      targetIdx = (idx + 1) % flatVisibleControls.length;
    } else if (e.key === 'ArrowUp') {
      targetIdx = (idx - 1 + flatVisibleControls.length) % flatVisibleControls.length;
    } else if (e.key === 'Home') {
      targetIdx = 0;
    } else if (e.key === 'End') {
      targetIdx = flatVisibleControls.length - 1;
    }

    if (targetIdx !== null) {
      e.preventDefault();
      const target = flatVisibleControls[targetIdx];
      const targetKey =
        target.type === 'group' ? `g-${target.gIdx}` : `c-${target.gIdx}-${target.cIdx}`;
      itemRefs.current[targetKey]?.focus();
    }
  };

  return (
    <div
      style={{ width: typeof width === 'number' ? `${width}px` : width, fontSize }}
      className={`select-none space-y-2 ${className}`}
      role="tree"
      aria-label="JALNETRA hierarchical navigation"
    >
      {items.map((group, gIdx) => {
        const isOpen = openGroups.has(gIdx);
        const children = group.children || [];
        const svgHeight = children.length * rowHeight;
        const elbowEndX = Math.max(trunk + radius + 6, indent - 6);
        const activeChildIndex = children.findIndex((c) => c.value === currentActive);
        const groupHasActive = activeChildIndex >= 0;

        return (
          <div key={group.label} className="space-y-0.5">
            <button
              ref={(el) => {
                itemRefs.current[`g-${gIdx}`] = el;
              }}
              type="button"
              aria-expanded={isOpen}
              aria-controls={`${menuId}-group-${gIdx}`}
              onClick={() => toggleGroup(gIdx)}
              onKeyDown={(e) => handleKeyDown(e, `g-${gIdx}`)}
              className="flex w-full items-center justify-between rounded px-2 py-1.5 text-left font-mono text-[10px] font-semibold uppercase tracking-[0.18em] transition-colors hover:bg-[#0B1F3A]/70 focus:outline-none focus:ring-1 focus:ring-[#28D7FF]"
              style={{ color: groupHasActive ? accentColor : '#91A4BC' }}
            >
              <span>{group.label}</span>
              <ChevronRight
                className={`h-3.5 w-3.5 transition-transform ${isOpen ? 'rotate-90' : ''}`}
                style={{ transitionDuration: `${isOpen ? drawDuration : foldDuration}ms` }}
                aria-hidden="true"
              />
            </button>

            <div
              id={`${menuId}-group-${gIdx}`}
              role="group"
              aria-label={group.label}
              style={{
                maxHeight: isOpen ? `${svgHeight + 8}px` : '0px',
                opacity: isOpen ? 1 : 0,
                transitionProperty: 'max-height, opacity',
                transitionDuration: `${isOpen ? drawDuration : foldDuration}ms`,
                transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
              }}
              className="relative overflow-hidden"
            >
              {children.length > 0 && (
                <svg
                  width={indent}
                  height={svgHeight}
                  viewBox={`0 0 ${indent} ${svgHeight}`}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-0 top-0"
                >
                  {children.map((child, cIdx) => {
                    const yMid = cIdx * rowHeight + rowHeight / 2;
                    const yStart = cIdx === 0 ? 0 : (cIdx - 1) * rowHeight + rowHeight / 2;
                    const r = Math.min(radius, rowHeight / 2 - 2, elbowEndX - trunk);
                    const isChildActive = child.value === currentActive;
                    const d = `M ${trunk} ${yStart} L ${trunk} ${yMid - r} Q ${trunk} ${yMid} ${trunk + r} ${yMid} L ${elbowEndX} ${yMid}`;
                    const pathLen = 120;

                    return (
                      <path
                        key={child.value}
                        d={d}
                        fill="none"
                        stroke={isChildActive ? accentColor : lineColor}
                        strokeWidth={isChildActive ? lineWidth + 0.4 : lineWidth}
                        strokeLinecap="round"
                        strokeDasharray={pathLen}
                        strokeDashoffset={isOpen ? 0 : pathLen}
                        style={{
                          transitionProperty: 'stroke-dashoffset, stroke',
                          transitionDuration: `${isOpen ? drawDuration : foldDuration}ms`,
                          transitionDelay: isOpen ? `${cIdx * 35}ms` : '0ms',
                        }}
                      />
                    );
                  })}
                </svg>
              )}

              <ul className="space-y-0">
                {children.map((child, cIdx) => {
                  const isActive = child.value === currentActive;
                  return (
                    <li key={child.value} style={{ height: `${rowHeight}px` }}>
                      <button
                        ref={(el) => {
                          itemRefs.current[`c-${gIdx}-${cIdx}`] = el;
                        }}
                        type="button"
                        role="treeitem"
                        aria-selected={isActive}
                        onClick={() => handleSelect(child)}
                        onKeyDown={(e) => handleKeyDown(e, `c-${gIdx}-${cIdx}`)}
                        style={{
                          paddingLeft: `${indent}px`,
                          height: `${rowHeight}px`,
                          color: isActive ? accentColor : color,
                        }}
                        className={`group flex w-full items-center justify-between rounded pr-2.5 text-left text-[13px] font-medium transition-colors focus:outline-none focus:ring-1 focus:ring-[#28D7FF] ${
                          isActive
                            ? 'bg-[#1677FF]/12 font-semibold'
                            : 'hover:bg-[#0B1F3A]/60 hover:text-[#F5F8FF]'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          {child.icon && (
                            <HugeiconsIcon
                              icon={child.icon}
                              size={16}
                              strokeWidth={1.75}
                              color={isActive ? accentColor : '#91A4BC'}
                              className="shrink-0"
                            />
                          )}
                          <span className="truncate">{child.label}</span>
                        </span>

                        <span className="ml-2 flex items-center gap-1.5">
                          {child.badge > 0 && (
                            <span className="rounded-full bg-rose-500/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-rose-300">
                              {child.badge}
                            </span>
                          )}
                          {isActive && (
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{
                                backgroundColor: accentColor,
                                boxShadow: `0 0 8px ${accentColor}`,
                              }}
                              aria-hidden="true"
                            />
                          )}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        );
      })}
    </div>
  );
}
