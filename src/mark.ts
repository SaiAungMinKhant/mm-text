import { hasMyanmar } from "./script.ts";

const SILENT = "script, style, noscript, template, option, optgroup";
const FIELDS = "input:not([type=password]), textarea, select";
const EDITABLE = "[contenteditable]:not([contenteditable=false])";
/** The elements marked here, and not by the page itself. Kept through a stop, so that a new start knows them. */
const marked = new WeakSet<Element>();

type Typed = HTMLInputElement | HTMLTextAreaElement;
const isTyped = (node: unknown): node is Typed =>
  node instanceof HTMLInputElement || node instanceof HTMLTextAreaElement;

/** Editors such as TipTap redraw what is changed inside them, so they are marked whole. */
const holderOf = (element: Element) => {
  let holder = element.closest("select") ?? element;
  for (let editor = element.closest(EDITABLE); editor; editor = editor.parentElement?.closest(EDITABLE) ?? null) holder = editor;
  return holder;
};

/** Without what is in the elements inside it: those are marked by themselves. */
const textOf = (element: Element) =>
  isTyped(element)
    ? // A hint counts while it is hidden too, or the field would change its height at the first letter.
      element.value + element.placeholder
    : element instanceof HTMLSelectElement
      ? [element.textContent, ...[...element.querySelectorAll("[label]")].map((part) => part.getAttribute("label"))].join("")
      : element.matches(EDITABLE)
        ? element.textContent
        : [...element.childNodes].map((node) => (node instanceof Text ? node.data : "")).join("");

/** Marks every element whose own text holds Myanmar script with data-mm, now and as the page changes. Returns a stop. */
export function markMyanmar(root: HTMLElement = document.body) {
  const check = (element: Element) => {
    if (element.matches(SILENT) || element.matches("[type=password]")) return;
    const myanmar = hasMyanmar(textOf(element) ?? "");
    if (myanmar && !element.hasAttribute("data-mm")) {
      element.setAttribute("data-mm", "");
      marked.add(element);
    } else if (!myanmar && marked.delete(element)) element.removeAttribute("data-mm");
  };
  const holdersIn = (node: Element, found = new Set<Element>()) => {
    const texts = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    while (texts.nextNode()) found.add(holderOf(texts.currentNode.parentElement!));
    for (const field of node.querySelectorAll(FIELDS)) found.add(field);
    if (node.matches(FIELDS)) found.add(node);
    return found;
  };
  const observer = new MutationObserver((records) => {
    const found = new Set<Element>();
    for (const { type, target, addedNodes } of records) {
      if (type === "characterData") {
        if (target.parentElement) found.add(holderOf(target.parentElement));
      } else if (type === "attributes") {
        found.add(isTyped(target) ? target : holderOf(target as Element));
      } else if (target instanceof Element) {
        found.add(holderOf(target));
        for (const added of addedNodes) if (added instanceof Element) holdersIn(added, found);
      }
    }
    found.forEach(check);
  });
  observer.observe(root, {
    childList: true, characterData: true, subtree: true, attributeFilter: ["value", "placeholder", "type", "label"],
  });
  const stopFields = watchFields(root, check);
  // A form tells of a reset before it happens.
  const reset = ({ target }: Event) => setTimeout(() => holdersIn(target as Element).forEach(check));
  root.addEventListener("reset", reset);
  holdersIn(root).forEach(check);
  return () => {
    observer.disconnect();
    stopFields();
    root.removeEventListener("reset", reset);
  };
}

/** What is typed into a field, or put there by code, is no part of the page's tree, so no observer hears of it. */
function watchFields(root: HTMLElement, check: (field: Typed) => void) {
  const typed = ({ target }: Event) => {
    if (isTyped(target)) check(target);
  };
  root.addEventListener("input", typed);
  let stopped = false;

  const undo = [HTMLInputElement.prototype, HTMLTextAreaElement.prototype].map((fields) => {
    const own = Object.getOwnPropertyDescriptor(fields, "value")!;
    const set = function (this: Typed, value: string) {
      own.set!.call(this, value);
      if (!stopped && root.contains(this)) check(this);
    };
    Object.defineProperty(fields, "value", { ...own, set });
    return () => {
      if (Object.getOwnPropertyDescriptor(fields, "value")!.set === set) Object.defineProperty(fields, "value", own);
    };
  });
  return () => {
    stopped = true;
    root.removeEventListener("input", typed);
    for (const back of undo) back();
  };
}
