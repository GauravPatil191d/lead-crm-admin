"use client";

import { createPortal } from "react-dom";
import { useEffect, useId, useRef, useState } from "react";
import type { LeadTag } from "@/context/LeadProvider";
import "./style.css";

interface TagPickerProps {
  formId: string;
  id: string;
  tags: LeadTag[];
  initialSelectedIds?: string[];
}

interface MenuPosition {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
}

export default function TagPicker({
  formId,
  id,
  tags,
  initialSelectedIds = [],
}: TagPickerProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>(initialSelectedIds);
  const [isOpen, setIsOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState<MenuPosition | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const generatedMenuId = useId();
  const menuId = `${generatedMenuId}-tag-menu`;

  function updateMenuPosition() {
    const trigger = triggerRef.current;
    if (!trigger) {
      return;
    }

    const rect = trigger.getBoundingClientRect();
    const estimatedHeight =
      tags.length > 0 ? Math.min(tags.length * 35 + 10, 220) : 42;
    const menuHeight = Math.min(
      menuRef.current?.scrollHeight ?? estimatedHeight,
      220,
    );
    const spaceBelow = window.innerHeight - rect.bottom - 8;
    const spaceAbove = rect.top - 8;
    const openAbove = spaceBelow < menuHeight && spaceAbove > spaceBelow;
    const availableSpace = openAbove ? spaceAbove : spaceBelow;
    const maxHeight = Math.max(80, Math.min(220, availableSpace));
    const width = Math.min(
      Math.max(rect.width, 220),
      window.innerWidth - 16,
    );
    const left = Math.max(
      8,
      Math.min(rect.left, window.innerWidth - width - 8),
    );
    const proposedTop = openAbove
      ? rect.top - Math.min(menuHeight, maxHeight) - 4
      : rect.bottom + 4;
    const top = Math.max(
      8,
      Math.min(proposedTop, window.innerHeight - maxHeight - 8),
    );

    setMenuPosition({ top, left, width, maxHeight });
  }

  function toggleMenu() {
    if (isOpen) {
      setIsOpen(false);
      setMenuPosition(null);
      return;
    }

    setIsOpen(true);
    setMenuPosition(null);
  }

  function updateSelection(tagId: string, isSelected: boolean) {
    setSelectedIds((current) => {
      if (isSelected) {
        return current.includes(tagId) ? current : [...current, tagId];
      }

      return current.filter((selectedId) => selectedId !== tagId);
    });
  }

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    updateMenuPosition();

    function handlePointerDown(event: PointerEvent) {
      const target = event.target;
      if (
        target instanceof Node &&
        !triggerRef.current?.contains(target) &&
        !menuRef.current?.contains(target)
      ) {
        setIsOpen(false);
        setMenuPosition(null);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
        setMenuPosition(null);
        triggerRef.current?.focus();
      }
    }

    window.addEventListener("resize", updateMenuPosition);
    window.addEventListener("scroll", updateMenuPosition, true);
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("resize", updateMenuPosition);
      window.removeEventListener("scroll", updateMenuPosition, true);
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, tags.length]);

  return (
    <>
      <button
        aria-controls={menuId}
        aria-expanded={isOpen}
        className="tag-picker-trigger"
        id={id}
        onClick={toggleMenu}
        ref={triggerRef}
        type="button"
      >
        <span>
          {selectedIds.length === 0
            ? "Select tags"
            : `${selectedIds.length} tag${selectedIds.length === 1 ? "" : "s"} selected`}
        </span>
        <span aria-hidden="true" className="tag-picker-chevron" />
      </button>
      {isOpen && menuPosition
        ? createPortal(
            <div
              aria-label="Lead tags"
              className="tag-picker-menu"
              id={menuId}
              ref={menuRef}
              role="group"
              style={{
                top: menuPosition.top,
                left: menuPosition.left,
                width: menuPosition.width,
                maxHeight: menuPosition.maxHeight,
              }}
            >
              {tags.length > 0 ? (
                tags.map((tag) => (
                  <label className="tag-picker-option" key={tag._id}>
                    <input
                      checked={selectedIds.includes(tag._id)}
                      form={formId}
                      name="tags"
                      onChange={(event) =>
                        updateSelection(tag._id, event.currentTarget.checked)
                      }
                      type="checkbox"
                      value={tag._id}
                    />
                    <span>{tag.name}</span>
                  </label>
                ))
              ) : (
                <p className="tag-picker-empty">No tags available.</p>
              )}
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
