// The design-system bundle is a classic script that reads React from window.
// This module must be imported before ./bundle.js (see ./index.ts).
import React from 'react';
import ReactDOM from 'react-dom';

const w = window as unknown as { React: typeof React; ReactDOM: typeof ReactDOM };
w.React = React;
w.ReactDOM = ReactDOM;

// the design system's own labels are translated through the game's dictionary (see the patch in bundle.js)
import { trMsg } from "../i18n";
(window as unknown as { __fdLabel?: (s: string) => string }).__fdLabel = (s: string) => trMsg(s);
