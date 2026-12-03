"use client";

import { isControl, rankWith } from "@jsonforms/core";

import { RANK } from "src/components/apply-form/jsonforms/renderers/rank";

/**
 * Hide a control no other renderer matches, instead of JSON Forms' "No applicable renderer
 * found". The server logs each one when the form loads (`findUnsupportedControls`).
 */
export const UswdsUnknownRenderer = () => null;

export const uswdsUnknownRendererTester = rankWith(RANK.UNKNOWN, isControl);

export default UswdsUnknownRenderer;
