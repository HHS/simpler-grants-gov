import { describe, expect, it } from "vitest";
import * as XLSX from "xlsx";

import { datFields } from "./dat.ts";

describe("datFields", () => {
  const workbook = (rows: unknown[][]) => {
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(
      book,
      XLSX.utils.aoa_to_sheet(rows),
      "Form DAT",
    );
    return XLSX.write(book, { type: "buffer", bookType: "xls" }) as Uint8Array;
  };
  const HEADER = [
    "Field #",
    "Field\nLabel",
    "Required?",
    "Data Type",
    "Max # of\nChars or\nMax Value",
    "Maximum\nOccurrences",
    "Field\nImplementation",
    "Help Tip",
  ];

  it("reads input rows and skips labels and buttons", () => {
    const dat = datFields(
      workbook([
        ["FORM TITLE:"],
        HEADER,
        ["1", "OMB Number", "", "", "", "", "Label", ""],
        [
          "5",
          "* Organization Name:",
          "Yes",
          "AN",
          60,
          1,
          "Field",
          "Enter the name.",
        ],
        ["8-1", "Delete Entry", "", "", "", "", "Button", ""],
      ]),
    );
    expect([...dat]).toEqual([
      [
        "5",
        {
          order: 0,
          label: "* Organization Name",
          help: "Enter the name.",
          required: "yes",
          rules: { maxLength: 60, maxOccurs: 1 },
        },
      ],
    ]);
  });

  it("distinguishes an integer ceiling from a text length", () => {
    const dat = datFields(
      workbook([
        HEADER,
        ["A-01", "Trainees", "No", "INTEGER", 999, 1, "Field", ""],
        ["A-02", "Name", "No", "AN", 50, 1, "Field", ""],
      ]),
    );
    expect(dat.get("A-01")?.rules.maxLength).toBeUndefined();
    expect(dat.get("A-02")?.rules.maxLength).toBe(50);
  });

  it("does not treat a decimal rate cap as a character limit", () => {
    const dat = datFields(
      workbook([
        HEADER,
        ["B-01-03", "Rate", "No", "DECIMAL(2)", 999.99, 4, "Field", ""],
      ]),
    );
    expect(dat.get("B-01-03")?.rules).toEqual({ maxOccurs: 4 });
    expect(dat.get("B-01-03")?.unstated).toContain("maxLength");
  });

  it("reads no length from fixed lists", () => {
    const dat = datFields(
      workbook([HEADER, ["7-14", "State:", "No", "LIST", 55, 4, "Popup", ""]]),
    );
    expect(dat.get("7-14")?.rules).toEqual({ maxOccurs: 4 });
  });

  it("keeps a Popup's max characters apart from its length", () => {
    const dat = datFields(
      workbook([
        HEADER,
        ["5a-02", "Prefix:", "No", "LIST", 10, 1, "Popup", ""],
      ]),
    );
    expect(dat.get("5a-02")?.popupMax).toBe(10);
  });

  it("does not read a currency maximum as a text length", () => {
    const dat = datFields(
      workbook([
        HEADER,
        [
          "15a-1",
          "Federal ($):",
          "Yes",
          "$",
          "999999999999.99",
          1,
          "Field",
          "Enter the dollar amount.",
        ],
      ]),
    );
    expect(dat.get("15a-1")?.rules).toEqual({ maxOccurs: 1 });
  });

  it("marks maxLength as unstated on a currency row", () => {
    const dat = datFields(
      workbook([
        HEADER,
        [
          "15a-1",
          "Federal ($):",
          "Yes",
          "$",
          "999999999999.99",
          1,
          "Field",
          "",
        ],
      ]),
    );
    expect(dat.get("15a-1")?.unstated).toEqual(["maxLength"]);
  });

  it("keeps post-populated label values without treating headings as answers", () => {
    const dat = datFields(
      workbook([
        [...HEADER, "Field Type"],
        ["7-1", "Certification", "", "", "", "", "Label", "", ""],
        [
          "7-4",
          "Signature:",
          "Yes",
          "AN",
          144,
          1,
          "Label",
          "Upon submission.",
          "Post-Populated",
        ],
        [
          "7-5",
          "Date Signed:",
          "Yes",
          "DATE",
          "",
          1,
          "Label",
          "Upon submission.",
          "Post-Populated",
        ],
      ]),
    );
    expect([...dat.keys()]).toEqual(["7-4", "7-5"]);
    expect(dat.get("7-4")?.rules.maxLength).toBe(144);
    expect(dat.get("7-5")?.required).toBe("yes");
  });

  it("skips radio choices that have no element of their own", () => {
    const dat = datFields(
      workbook([
        [...HEADER, "Agency Field Name"],
        [
          "20-0",
          "* Delinquent On Federal Debt?",
          "Yes",
          "LIST",
          "",
          1,
          "Radio Group",
          "",
          "DelinquentFederalDebt",
        ],
        ["20-1", "Yes", "No", "", "", 1, "Radio", "", ""],
        ["20-2", "No", "No", "", "", 1, "Radio", "", ""],
        ["21-1", "Other", "No", "", "", 1, "Radio", "", "OtherChoice"],
      ]),
    );
    expect([...dat.keys()]).toEqual(["20-0", "21-1"]);
  });

  it("marks the label as unstated when it's blank", () => {
    const dat = datFields(
      workbook([
        HEADER,
        ["14-0", "14. Areas Affected:", "", "", "", "", "Label", ""],
        ["14-1", "", "No", "FILE", "", 1, "Single_File", "Attach a file."],
      ]),
    );
    expect(dat.get("14-1")).toMatchObject({ unstated: ["label"] });
    expect(dat.get("14-1")?.label).toBeUndefined();
  });

  it("keeps a post-populated label the DAT spells Post-populate", () => {
    const dat = datFields(
      workbook([
        [...HEADER, "Field Type"],
        [
          "3-1",
          "* 3. DATE RECEIVED:",
          "Yes",
          "DATE",
          "",
          1,
          "Label",
          "",
          "Post-populate",
        ],
      ]),
    );
    expect([...dat.keys()]).toEqual(["3-1"]);
  });

  it("keeps asterisk on required labels", () => {
    const dat = datFields(
      workbook([
        HEADER,
        ["7-14", "  *   State:", "No", "LIST", 55, 4, "Popup", ""],
      ]),
    );
    expect(dat.get("7-14")?.label).toBe("* State");
  });

  it("reads worded bound as unbounded", () => {
    const dat = datFields(
      workbook([
        HEADER,
        ["9", "Note:", "No", "AN", 10, "Unbounded", "Field", ""],
      ]),
    );
    expect(dat.get("9")?.rules.maxOccurs).toBe("unbounded");
  });
});
