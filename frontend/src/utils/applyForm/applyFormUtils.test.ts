import { RJSFSchema } from "@rjsf/utils";
import Ajv from "ajv";
import { UiSchema } from "src/types/applyForm/types";
import sflllSchema from "src/utils/applyForm/sflll.mock.json";

import {
  addPrintWidgetToFields,
  buildWarningTree,
  condenseFormSchemaProperties,
  findValidationErrors,
  formatValidationWarning,
  getFieldListLabelFromDefinition,
  getFieldNameForHtml,
  getFieldSchema,
  getFieldsForNav,
  getHtmlFieldForWarning,
  getKeyParentPath,
  getRequiredProperties,
  isFieldRequired,
  jsonSchemaPointerToPath,
  pointerToFieldName,
  processFormSchema,
  pruneEmptyNestedFields,
  shapeFormData,
} from "./applyFormUtils";

const mockMergeAllOf = jest.fn();
const mockExtricateConditionalValidationRules = jest.fn();

jest.mock("json-schema-merge-allof", () => ({
  __esModule: true,
  default: (...args: unknown[]) => mockMergeAllOf(...args) as unknown,
}));

jest.mock("src/utils/applyForm/formSchemaProcessors", () => ({
  extricateConditionalValidationRules: (properties: unknown) =>
    mockExtricateConditionalValidationRules(properties) as unknown,
}));

describe("shapeFormData", () => {
  it("should shape form data to the form schema", () => {
    const shapedFormData = {
      name: "test",
      dob: "01/01/1900",
      address: "test street",
      state: "PA",
    };

    const formData = new FormData();
    formData.append("dob", "01/01/1900");
    formData.append("address", "test street");
    formData.append("name", "test");
    formData.append("state", "PA");

    const data = shapeFormData(formData, {});

    expect(data).toMatchObject(shapedFormData);
  });
  it("should shape nested form data", () => {
    const shapedFormData = {
      name: "test",
      dob: "01/01/1900",
      address: {
        street: "test street",
        zip: "1234",
        state: "XX",
        question: {
          rent: "yes",
        },
      },
      tasks: [
        {
          title: "Submit form",
          done: false,
        },
        {
          title: "Start form",
          done: true,
        },
      ],
      todos: ["email", "write"],
    };

    const tasks: Array<{ title: string; done: string }> = [
      { title: "Submit form", done: "false" },
      { title: "Start form", done: "true" },
    ];
    const formData = new FormData();

    formData.append("name", "test");
    formData.append("dob", "01/01/1900");
    formData.append("address--street", "test street");
    formData.append("address--state", "XX");
    formData.append("address--zip", "1234");
    formData.append("address--question--rent", "yes");

    tasks.forEach((obj, index) => {
      (Object.keys(obj) as Array<keyof typeof obj>).forEach((key) => {
        formData.append(`tasks[${index}]--${key}`, String(obj[key]));
      });
    });
    formData.append("todos[0]", "email");
    formData.append("todos[1]", "write");

    const data = shapeFormData(formData, {});
    expect(data).toMatchObject(shapedFormData);
  });
  it.each(["null", "true", '"Dr. Ada Example"', '["Dr. Ada Example"]'])(
    "keeps text that looks like JSON in a string field (%p)",
    (text) => {
      const formSchema: RJSFSchema = {
        type: "object",
        properties: { answer: { type: "string", maxLength: 4000 } },
      };
      const formData = new FormData();
      formData.append("answer", text);

      expect(shapeFormData(formData, formSchema)).toEqual({ answer: text });
    },
  );

  it("counts each line break in a string field as one character", () => {
    const formSchema: RJSFSchema = {
      type: "object",
      properties: { answer: { type: "string", maxLength: 4000 } },
    };
    const formData = new FormData();
    formData.append("answer", `${"a".repeat(3998)}\r\nb`);

    expect(shapeFormData(formData, formSchema)).toEqual({
      answer: `${"a".repeat(3998)}\nb`,
    });
  });
});

describe("getFieldSchema", () => {
  it("should return the schema for a single field with only a definition", () => {
    const formSchema: RJSFSchema = {
      type: "object",
      properties: {
        name: { type: "string", title: "Name", maxLength: 50 },
      },
    };

    const definition = "/properties/name";

    const result = getFieldSchema({ schema: {}, definition, formSchema });
    expect(result).toEqual({ type: "string", title: "Name", maxLength: 50 });
  });

  it("should merge the schema from the uiFieldObject with the form schema", () => {
    const formSchema: RJSFSchema = {
      type: "object",
      properties: {
        name: { type: "string", title: "Name", maxLength: 50 },
      },
    };

    const definition = "/properties/name";
    const schema = { title: "Custom Name", minLength: 5 };

    const result = getFieldSchema({ schema, definition, formSchema });
    expect(result).toEqual({
      type: "string",
      // overridden the beh uiFieldObject schema
      title: "Custom Name",
      maxLength: 50,
      // added from the uiFieldObject schema
      minLength: 5,
    });
  });
});

describe("pruneEmptyNestedFields", () => {
  it("returns flat object with undefined fields removed", () => {
    const flat = {
      thing: 1,
      another: "string",
      bad: undefined,
      stuff: [2, "hi"],
    };
    expect(pruneEmptyNestedFields(flat)).toEqual({
      thing: 1,
      another: "string",
      stuff: [2, "hi"],
    });
  });
  it("returns empty object if passed an empty object or object with only undefined fields", () => {
    const empty = {};
    expect(pruneEmptyNestedFields(empty)).toEqual(empty);
  });
  it.each([false, 0])(
    "keeps a nested object whose only answer is %s",
    (answer) => {
      expect(
        pruneEmptyNestedFields({ debt: { answer, explanation: undefined } }),
      ).toEqual({ debt: { answer } });
    },
  );
  it("prunes all empty objects and objects containing only undefined properties", () => {
    const undefinedFields = {
      whatever: {
        again: { something: undefined },
        another: undefined,
        more: {},
      },
    };
    expect(pruneEmptyNestedFields(undefinedFields)).toEqual({});
  });
  it("removes nested objects containing only undefined properties or objects with only undefined properties", () => {
    expect(
      pruneEmptyNestedFields({
        thing: "stuff",
        another: {
          nested: {
            bad: undefined,
          },
        },
        keepMe: {
          here: {
            ok: "sure",
          },
          remove: {
            me: undefined,
          },
        },
      }),
    ).toEqual({
      thing: "stuff",
      keepMe: {
        here: {
          ok: "sure",
        },
      },
    });
  });
  it("removes empty nested objects from within arrays", () => {
    expect(
      pruneEmptyNestedFields({
        thing: [
          {
            stuff: {
              more: undefined,
            },
            here: "it is",
          },
        ],
      }),
    ).toEqual({
      thing: [{ here: "it is" }],
    });
  });
  it("removes empty array values from arrays", () => {
    expect(
      pruneEmptyNestedFields({
        thing: [
          {
            stuff: {
              more: undefined,
            },
            here: undefined,
          },
        ],
      }),
    ).toEqual({
      thing: [],
    });
  });
  it("removes empty array values from nested arrays", () => {
    expect(
      pruneEmptyNestedFields({
        thing: [
          {
            stuff: [
              {
                more: undefined,
              },
            ],
            here: undefined,
          },
        ],
      }),
    ).toEqual({
      thing: [
        {
          stuff: [],
        },
      ],
    });
  });
});

describe("getFieldNameForHtml", () => {
  it("returns correct field name based on definition, removing properties and adding delimiter", () => {
    expect(
      getFieldNameForHtml({
        definition: "/properties/something/properties/somethingElse",
      }),
    ).toEqual("something--somethingElse");
  });
  // this may not actually work
  it("returns correct field name based on schema", () => {
    expect(
      getFieldNameForHtml({
        schema: {
          title: "a bunch of stuff",
        },
      }),
    ).toEqual("a-bunch-of-stuff");

    expect(
      getFieldNameForHtml({
        schema: {},
      }),
    ).toEqual("untitled");
  });
});

describe("processFormSchema", () => {
  beforeEach(() => {
    mockMergeAllOf.mockImplementation((input: unknown) => input);

    mockExtricateConditionalValidationRules.mockImplementation(
      (properties: RJSFSchema) => ({
        propertiesWithoutComplexConditionals: properties,
        conditionalValidationRules: { path: [{ rule: "something " }] },
      }),
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("calls extricateConditionalValidationRules with formSchema.properties", () => {
    const properties: NonNullable<RJSFSchema["properties"]> = {
      foo: { type: "string" },
    };

    processFormSchema({ properties });

    expect(mockExtricateConditionalValidationRules).toHaveBeenCalledTimes(1);
    expect(mockExtricateConditionalValidationRules).toHaveBeenCalledWith(
      properties,
    );
  });

  it("defaults to empty properties when formSchema.properties is undefined", () => {
    processFormSchema({});

    expect(mockExtricateConditionalValidationRules).toHaveBeenCalledTimes(1);
    expect(mockExtricateConditionalValidationRules).toHaveBeenCalledWith({});
  });

  it("calls mergeAllOf with the properties returned from extricateConditionalValidationRules", () => {
    const propertiesWithoutComplexConditionals: NonNullable<
      RJSFSchema["properties"]
    > = {
      keepMe: { type: "string" },
      allOf: { type: "string" },
    };

    mockExtricateConditionalValidationRules.mockReturnValue({
      propertiesWithoutComplexConditionals,
      conditionalValidationRules: { path: [{ rule: "something " }] },
    });

    processFormSchema({ properties: { ignored: { type: "string" } } });

    expect(mockMergeAllOf).toHaveBeenCalledTimes(1);
    expect(mockMergeAllOf).toHaveBeenCalledWith({
      properties: propertiesWithoutComplexConditionals,
    });
  });

  it("returns the expected combination of original schema and merged properties", () => {
    mockMergeAllOf.mockImplementation((input: unknown) => {
      const typedInput = input as { properties?: Record<string, unknown> };
      const copiedProperties = { ...(typedInput.properties ?? {}) };
      delete copiedProperties.allOf;
      return { properties: copiedProperties };
    });

    const processed = processFormSchema({
      others: { just: "for fun" },
      properties: {
        dereferenced: { type: "string" },
        allOf: { type: "string" },
      },
    });

    expect(processed.formSchema).toEqual({
      others: { just: "for fun" },
      properties: {
        dereferenced: { type: "string" },
      },
    });

    expect(processed.conditionalValidationRules).toEqual({
      path: [{ rule: "something " }],
    });
  });

  it("rethrows if a processor throws", () => {
    mockExtricateConditionalValidationRules.mockImplementation(() => {
      throw new Error("boom");
    });

    expect(() => processFormSchema({ properties: {} })).toThrow("boom");
  });
});

describe("condenseFormSchemaProperties", () => {
  const noProperties = {
    path: {
      thing: {
        cool: "value",
      },
      list: ["of", "stuff"],
    },
    secondary: 2,
  };
  it("leaves an object with no 'properties' unchanged", () => {
    expect(condenseFormSchemaProperties(noProperties)).toEqual(noProperties);
  });
  it("brings contents of 'properties' attributes up one level", () => {
    expect(
      condenseFormSchemaProperties({
        path: {
          properties: {
            thing: {
              cool: "value",
            },
            properties: {
              list: ["of", "stuff"],
            },
          },
        },
        properties: {
          secondary: 2,
        },
      }),
    ).toEqual(noProperties);
  });
});

describe("getRequiredProperties", () => {
  it("returns an empty array for a schema with no required fields", () => {
    expect(
      getRequiredProperties({
        properties: {
          something: {
            type: "string",
          },
        },
      }),
    ).toEqual([]);
  });
  it("returns a list of all unconditionally required property paths within a schema", () => {
    expect(getRequiredProperties(sflllSchema as RJSFSchema)).toEqual([
      "federal_action_type",
      "federal_action_status",
      "report_type",
      "reporting_entity/entity_type",
      "reporting_entity/applicant_reporting_entity/organization_name",
      "reporting_entity/applicant_reporting_entity/address/street1",
      "reporting_entity/applicant_reporting_entity/address/city",
      "federal_agency_department",
      "lobbying_registrant/individual/first_name",
      "lobbying_registrant/individual/last_name",
      "individual_performing_service/individual/first_name",
      "individual_performing_service/individual/last_name",
      "signature_block/name/first_name",
      "signature_block/name/last_name",
    ]);
  });
});

describe("jsonPointerToPath", () => {
  it("converts pointer to JSON path", () => {
    expect(jsonSchemaPointerToPath("/properties/foo/properties/bar")).toBe(
      "$.foo.bar",
    );
  });
});

describe("getFieldsForNav", () => {
  it("returns nav items for schema", () => {
    const schema = [
      { name: "section1", type: "section", label: "Section 1", children: [] },
      { name: "section2", type: "section", label: "Section 2", children: [] },
    ] as UiSchema;
    expect(getFieldsForNav(schema)).toEqual([
      { href: "form-section-section1", text: "Section 1" },
      { href: "form-section-section2", text: "Section 2" },
    ]);
  });
  it("returns empty array for non-array input", () => {
    expect(getFieldsForNav({} as never)).toEqual([]);
  });
});

describe("getKeyParentPath", () => {
  it("returns combined and cleaned path", () => {
    expect(getKeyParentPath("foo", "parent/properties")).toBe("parent/foo");
  });
  it("returns key if no parent", () => {
    expect(getKeyParentPath("foo")).toBe("foo");
  });
});

describe("isFieldRequired", () => {
  it("returns true if definition is in requiredFields", () => {
    expect(isFieldRequired("/properties/foo", ["foo"])).toBe(true);
  });
  it("returns false if not required", () => {
    expect(isFieldRequired("/properties/bar", ["foo"])).toBe(false);
  });
  it("handles array of definitions", () => {
    expect(
      isFieldRequired(["/properties/foo", "/properties/bar"], ["bar"]),
    ).toBe(true);
  });
});

describe("buildWarningTree", () => {
  it("returns formatted warnings for matching fields", () => {
    const formUiSchema = [
      {
        type: "field" as const,
        definition: "/properties/name" as const,
        schema: { title: "Name", type: "string" },
      },
      {
        type: "field" as const,
        definition: "/properties/email" as const,
        schema: { title: "Email", type: "string" },
      },
    ];
    const formValidationWarnings = [
      {
        field: "$.name",
        message: "Name is required",
        formatted: "Name is required",
        htmlField: "name",
        type: "required",
        value: "",
        definition: "/properties/name",
      },
      {
        field: "$.email",
        message: "Email is invalid",
        formatted: "Email is invalid",
        htmlField: "email",
        type: "format",
        value: "",
        definition: "/properties/email",
      },
    ];
    const formSchema = {
      type: "object" as const,
      properties: {
        name: { type: "string" as const, title: "Name" },
        email: { type: "string" as const, title: "Email" },
      },
    };
    const result = buildWarningTree(
      formUiSchema,
      null,
      formValidationWarnings,
      formSchema,
    );
    expect(result).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          field: "$.name",
          formatted: "Name is required",
        }),
        expect.objectContaining({
          field: "$.email",
          formatted: "Email is invalid",
        }),
      ]),
    );
  });

  it("returns empty array if no matching warnings", () => {
    const formUiSchema = [
      {
        type: "field" as const,
        definition: "/properties/age" as const,
        schema: { title: "Age", type: "number" },
      },
    ];
    const formValidationWarnings = [
      {
        field: "$.name",
        message: "Name is required",
        formatted: "Name is required",
        htmlField: "name",
        type: "required",
        value: "",
        definition: "/properties/name",
      },
    ];
    const formSchema = {
      type: "object" as const,
      properties: {
        age: { type: "number" as const, title: "Age" },
      },
    };
    const result = buildWarningTree(
      formUiSchema,
      null,
      formValidationWarnings,
      formSchema,
    );
    expect(result).toEqual([]);
  });

  it("handles nested fieldList nodes", () => {
    const uiSchema: UiSchema = [
      {
        type: "fieldList" as const,
        name: "contacts",
        label: "Contacts",
        children: [
          {
            type: "field" as const,
            definition: "/properties/name" as const,
            schema: { title: "Name", type: "string" },
          },
        ],
      },
    ];

    const warnings = [
      {
        field: "$.name",
        message: "name is required",
        formatted: "name is required",
        htmlField: "name",
        type: "required",
        value: "",
        definition: "/properties/name",
      },
    ];

    const formSchema = {
      type: "object" as const,
      properties: {
        name: { type: "string" as const, title: "Name" },
      },
    };

    const errors = buildWarningTree(uiSchema, null, warnings, formSchema);

    expect(errors.length).toBeGreaterThan(0);
    expect(errors[0].message).toBe("name is required");
  });

  it("handles fieldList nested under section", () => {
    const uiSchema: UiSchema = [
      {
        type: "section" as const,
        name: "root",
        label: "Root",
        children: [
          {
            type: "fieldList" as const,
            name: "contacts",
            label: "Contacts",
            children: [
              {
                type: "field" as const,
                definition: "/properties/email" as const,
                schema: { title: "Email", type: "string" },
              },
            ],
          },
        ],
      },
    ];

    const warnings = [
      {
        field: "$.email",
        message: "email is required",
        type: "required",
        value: "",
      },
    ];

    const formSchema = {
      type: "object" as const,
      properties: {
        email: { type: "string" as const, title: "Email" },
      },
    };

    const errors = buildWarningTree(uiSchema, null, warnings, formSchema);
    expect(errors.length).toBeGreaterThan(0);
  });

  it("preserves multiple row-aware warnings for the same FieldList child field", () => {
    const uiSchema: UiSchema = [
      {
        type: "fieldList",
        name: "contact_people_test",
        label: "Contact People",
        children: [
          {
            type: "field",
            definition:
              "/properties/contact_people_test/items/properties/first_name",
            schema: { title: "First Name", type: "string" },
          },
        ],
      },
    ];

    const warnings = [
      {
        field: "$.contact_people_test[1].first_name",
        message: "'first_name' is a required property",
        type: "required",
        value: null,
      },
      {
        field: "$.contact_people_test[2].first_name",
        message: "'first_name' is a required property",
        type: "required",
        value: null,
      },
    ];

    const formSchema: RJSFSchema = {
      type: "object",
      properties: {
        contact_people_test: {
          type: "array",
          items: {
            type: "object",
            properties: {
              first_name: {
                type: "string",
                title: "First Name",
              },
            },
          },
        },
      },
    };

    const result = buildWarningTree(uiSchema, null, warnings, formSchema);

    expect(result).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          field: "$.contact_people_test[1].first_name",
          htmlField: "contact_people_test[1]--first_name",
          formatted: "First Name is required",
        }),
        expect.objectContaining({
          field: "$.contact_people_test[2].first_name",
          htmlField: "contact_people_test[2]--first_name",
          formatted: "First Name is required",
        }),
      ]),
    );

    expect(result).toHaveLength(2);
  });
  it("builds a row-aware htmlField for FieldList child warnings", () => {
    const uiSchema: UiSchema = [
      {
        type: "fieldList",
        name: "contact_people_test",
        label: "Contact People",
        children: [
          {
            type: "field",
            definition:
              "/properties/contact_people_test/items/properties/first_name",
            schema: { title: "First Name", type: "string" },
          },
        ],
      },
    ];

    const warnings = [
      {
        field: "$.contact_people_test[2].first_name",
        message: "'first_name' is a required property",
        type: "required",
        value: null,
      },
    ];

    const formSchema: RJSFSchema = {
      type: "object",
      properties: {
        contact_people_test: {
          type: "array",
          items: {
            type: "object",
            properties: {
              first_name: {
                type: "string",
                title: "First Name",
              },
            },
          },
        },
      },
    };

    const result = buildWarningTree(uiSchema, null, warnings, formSchema);

    expect(result).toEqual([
      expect.objectContaining({
        field: "$.contact_people_test[2].first_name",
        htmlField: "contact_people_test[2]--first_name",
        formatted: "First Name is required",
      }),
    ]);
  });
});

it("pushes direct warnings for uiSchema fields", () => {
  const uiSchema = [
    {
      type: "field" as const,
      definition: "/properties/foo" as const,
      schema: { title: "Foo" },
    },
  ];
  const warnings = [
    {
      field: "$.foo",
      message: "foo is required",
      type: "required",
      value: "",
    },
  ];

  const formSchema = {
    type: "object" as const,
    properties: { foo: { type: "string" as const, title: "Foo" } },
  };

  const errors = buildWarningTree(uiSchema, null, warnings, formSchema);

  expect(errors.length).toBeGreaterThan(0);
  expect(errors[0].message).toBe("foo is required");
});

it("handles nested uiSchema sections", () => {
  const uiSchema = [
    {
      type: "section" as const,
      label: "Section",
      name: "section",
      children: [
        {
          type: "field" as const,
          definition: "/properties/bar" as const,
          schema: { title: "Bar" },
        },
      ],
    },
  ];
  const warnings = [
    {
      field: "$.bar",
      message: "bar is required",
      type: "required",
      value: "",
    },
  ];
  const formSchema = {
    type: "object" as const,
    properties: { bar: { type: "string" as const, title: "Bar" } },
  };

  const errors = buildWarningTree(uiSchema, null, warnings, formSchema);

  expect(errors.length).toBeGreaterThan(0);
  expect(errors[0].message).toBe("bar is required");
});

describe("pointerToFieldName", () => {
  it("changes a pointer to a field name", () => {
    expect(pointerToFieldName("$.somethig[0].another.this_one")).toEqual(
      "somethig[0]--another--this_one",
    );
  });
});

describe("addPrintWidgetToFields", () => {
  it("converts regular fields to Print widget", () => {
    const uiSchema: UiSchema = [
      {
        type: "field" as const,
        definition: "/properties/name" as const,
        schema: { title: "Name", type: "string" },
        printDescription: true,
      },
      {
        type: "field" as const,
        definition: "/properties/email" as const,
        schema: { title: "Email", type: "string" },
        widget: "Text",
      },
    ];

    const result = addPrintWidgetToFields(uiSchema);

    expect(result).toEqual([
      {
        type: "field",
        definition: "/properties/name",
        schema: { title: "Name", type: "string" },
        printDescription: true,
        widget: "Print",
      },
      {
        type: "field",
        definition: "/properties/email",
        schema: { title: "Email", type: "string" },
        widget: "Print",
      },
    ]);
  });

  it("converts AttachmentArray widget to PrintAttachment widget", () => {
    const uiSchema: UiSchema = [
      {
        type: "field" as const,
        definition: "/properties/attachments" as const,
        schema: { title: "Attachments", type: "array" },
        widget: "AttachmentArray",
      },
    ];

    const result = addPrintWidgetToFields(uiSchema);

    expect(result).toEqual([
      {
        type: "field",
        definition: "/properties/attachments",
        schema: { title: "Attachments", type: "array" },
        widget: "PrintAttachment",
      },
    ]);
  });

  it("handles sections with nested fields", () => {
    const uiSchema: UiSchema = [
      {
        type: "section" as const,
        name: "personal-info",
        label: "Personal Information",
        children: [
          {
            type: "field" as const,
            definition: "/properties/firstName" as const,
            schema: { title: "First Name", type: "string" },
          },
          {
            type: "field" as const,
            definition: "/properties/documents" as const,
            schema: { title: "Documents", type: "array" },
            widget: "AttachmentArray",
          },
        ],
      },
    ];

    const result = addPrintWidgetToFields(uiSchema);

    expect(result).toEqual([
      {
        type: "section",
        name: "personal-info",
        label: "Personal Information",
        children: [
          {
            type: "field",
            definition: "/properties/firstName",
            schema: { title: "First Name", type: "string" },
            widget: "Print",
          },
          {
            type: "field",
            definition: "/properties/documents",
            schema: { title: "Documents", type: "array" },
            widget: "PrintAttachment",
          },
        ],
      },
    ]);
  });

  it("handles nested sections", () => {
    const uiSchema: UiSchema = [
      {
        type: "section" as const,
        name: "main-section",
        label: "Main Section",
        children: [
          {
            type: "section" as const,
            name: "sub-section",
            label: "Sub Section",
            children: [
              {
                type: "field" as const,
                definition: "/properties/nestedField" as const,
                schema: { title: "Nested Field", type: "string" },
                widget: "TextArea",
              },
            ],
          },
        ],
      },
    ];

    const result = addPrintWidgetToFields(uiSchema);

    expect(result).toEqual([
      {
        type: "section",
        name: "main-section",
        label: "Main Section",
        children: [
          {
            type: "section",
            name: "sub-section",
            label: "Sub Section",
            children: [
              {
                type: "field",
                definition: "/properties/nestedField",
                schema: { title: "Nested Field", type: "string" },
                widget: "Print",
              },
            ],
          },
        ],
      },
    ]);
  });

  it("handles mixed field and section types", () => {
    const uiSchema: UiSchema = [
      {
        type: "field" as const,
        definition: "/properties/topLevelField" as const,
        schema: { title: "Top Level Field", type: "string" },
      },
      {
        type: "section" as const,
        name: "form-section",
        label: "Form Section",
        children: [
          {
            type: "field" as const,
            definition: "/properties/sectionField" as const,
            schema: { title: "Section Field", type: "string" },
            widget: "Select",
          },
          {
            type: "field" as const,
            definition: "/properties/files" as const,
            schema: { title: "Files", type: "array" },
            widget: "AttachmentArray",
          },
        ],
      },
      {
        type: "field" as const,
        definition: "/properties/anotherTopField" as const,
        schema: { title: "Another Top Field", type: "boolean" },
        widget: "Checkbox",
      },
    ];

    const result = addPrintWidgetToFields(uiSchema);

    expect(result).toEqual([
      {
        type: "field",
        definition: "/properties/topLevelField",
        schema: { title: "Top Level Field", type: "string" },
        widget: "Print",
      },
      {
        type: "section",
        name: "form-section",
        label: "Form Section",
        children: [
          {
            type: "field",
            definition: "/properties/sectionField",
            schema: { title: "Section Field", type: "string" },
            widget: "Print",
          },
          {
            type: "field",
            definition: "/properties/files",
            schema: { title: "Files", type: "array" },
            widget: "PrintAttachment",
          },
        ],
      },
      {
        type: "field",
        definition: "/properties/anotherTopField",
        schema: { title: "Another Top Field", type: "boolean" },
        widget: "Print",
      },
    ]);
  });

  it("handles empty ui schema", () => {
    const uiSchema: UiSchema = [];
    const result = addPrintWidgetToFields(uiSchema);
    expect(result).toEqual([]);
  });

  it("preserves other field properties", () => {
    const uiSchema: UiSchema = [
      {
        type: "field" as const,
        definition: "/properties/customField" as const,
        schema: { title: "Custom Field", type: "string", maxLength: 100 },
        widget: "Text",
        name: "customFieldName",
      },
    ];

    const result = addPrintWidgetToFields(uiSchema);

    expect(result).toEqual([
      {
        type: "field",
        definition: "/properties/customField",
        schema: { title: "Custom Field", type: "string", maxLength: 100 },
        widget: "Print",
        name: "customFieldName",
      },
    ]);
  });

  it("preserves empty object array entries so FieldList validation can return child-level errors", () => {
    const result = pruneEmptyNestedFields(
      {
        contact_people_test: [{ first_name: "Jane" }, {}, {}],
      },
      {
        type: "object",
        properties: {
          contact_people_test: {
            type: "array",
            minItems: 2,
            items: {
              type: "object",
              properties: {
                first_name: { type: "string" },
              },
            },
          },
        },
      },
    );

    expect(result).toEqual({
      contact_people_test: [{ first_name: "Jane" }, {}, {}],
    });
  });

  it("handles fieldList with nested fields", () => {
    const uiSchema: UiSchema = [
      {
        type: "fieldList" as const,
        name: "contacts",
        label: "Contacts",
        children: [
          {
            type: "field" as const,
            definition: "/properties/firstName" as const,
            schema: { title: "First Name", type: "string" },
          },
          {
            type: "field" as const,
            definition: "/properties/docs" as const,
            schema: { title: "Docs", type: "array" },
            widget: "AttachmentArray",
          },
        ],
      },
    ];

    const result = addPrintWidgetToFields(uiSchema);

    expect(result).toEqual([
      {
        type: "fieldList",
        name: "contacts",
        label: "Contacts",
        children: [
          {
            type: "field",
            definition: "/properties/firstName",
            schema: { title: "First Name", type: "string" },
            widget: "Print",
          },
          {
            type: "field",
            definition: "/properties/docs",
            schema: { title: "Docs", type: "array" },
            widget: "PrintAttachment",
          },
        ],
      },
    ]);
  });

  describe("formatValidationWarning", () => {
    it("formats required property messages using the schema title", () => {
      expect(
        formatValidationWarning(
          "first_name",
          "'first_name' is a required property",
          {
            title: "First Name",
            type: "string",
          },
        ),
      ).toBe("First Name is required");
    });

    it("formats non-empty array messages using the schema title", () => {
      expect(
        formatValidationWarning("first_name", "[] should be non-empty", {
          title: "First Name",
          type: "string",
        }),
      ).toBe("First Name is required");
    });

    it("falls back to a generic field label when no title exists", () => {
      expect(
        formatValidationWarning(
          "first_name",
          "'first_name' is a required property",
        ),
      ).toBe("Field is required");
    });
  });

  describe("getHtmlFieldForWarning", () => {
    it("builds a row-aware html field for indexed FieldList warnings", () => {
      expect(
        getHtmlFieldForWarning({
          definition:
            "/properties/contact_people_test/items/properties/first_name",
          field: "$.contact_people_test[2].first_name",
          schema: {
            title: "First Name",
            type: "string",
          },
        }),
      ).toBe("contact_people_test[2]--first_name");
    });

    it("falls back to entry 0 when the FieldList warning is not indexed", () => {
      expect(
        getHtmlFieldForWarning({
          definition:
            "/properties/contact_people_test/items/properties/first_name",
          field: "$.contact_people_test",
          schema: {
            title: "First Name",
            type: "string",
          },
        }),
      ).toBe("contact_people_test[0]--first_name");
    });

    it("falls back to standard html field generation for non-FieldList definitions", () => {
      expect(
        getHtmlFieldForWarning({
          definition: "/properties/demo_text",
          field: "$.demo_text",
          schema: {
            title: "Demo Text",
            type: "string",
          },
        }),
      ).toBe("demo_text");
    });
  });

  describe("getFieldListLabelFromDefinition", () => {
    it("finds a top-level FieldList label", () => {
      const uiSchema: UiSchema = [
        {
          type: "fieldList",
          name: "contact_people_test",
          label: "Contact People",
          children: [],
        },
      ];

      expect(
        getFieldListLabelFromDefinition({
          definition:
            "/properties/contact_people_test/items/properties/first_name",
          uiSchema,
        }),
      ).toBe("Contact People");
    });

    it("finds a nested FieldList label inside a section", () => {
      const uiSchema: UiSchema = [
        {
          type: "section",
          name: "contacts-section",
          label: "Contacts Section",
          children: [
            {
              type: "fieldList",
              name: "contact_people_test",
              label: "Contact People",
              children: [],
            },
          ],
        },
      ];

      expect(
        getFieldListLabelFromDefinition({
          definition:
            "/properties/contact_people_test/items/properties/first_name",
          uiSchema,
        }),
      ).toBe("Contact People");
    });

    it("returns undefined when no matching FieldList exists", () => {
      expect(
        getFieldListLabelFromDefinition({
          definition:
            "/properties/contact_people_test/items/properties/first_name",
          uiSchema: [],
        }),
      ).toBeUndefined();
    });
  });

  describe("findValidationErrors", () => {
    it("explains conflicts per row using only the configured options", () => {
      const message = "The array is too long, expected a maximum length of 1";
      const warnings = [0, 1].map((row) => ({
        field: `$.people[${row}].choices`,
        message,
        type: "maxItems",
        value: null,
      }));
      const results = findValidationErrors(
        warnings,
        "/properties/people/items/properties/choices",
        {
          title: "Choices",
          type: "array",
          "x-exclusive-values": ["None", "Skip"],
        },
        {},
        [],
        {
          formData: {
            people: [
              { choices: ["Private", "None"] },
              { choices: ["First", "Second"] },
            ],
          },
        },
      );

      expect(results.map((warning) => warning.formatted)).toEqual([
        "For Choices, select “None” or “Skip” by itself or choose other options instead.",
        message,
      ]);
    });

    it("returns multiple row-aware warnings for the same FieldList child definition", () => {
      const warnings = [
        {
          field: "$.contact_people_test[1].first_name",
          message: "'first_name' is a required property",
          type: "required",
          value: null,
        },
        {
          field: "$.contact_people_test[2].first_name",
          message: "'first_name' is a required property",
          type: "required",
          value: null,
        },
      ];

      const formSchema: RJSFSchema = {
        type: "object",
        properties: {
          contact_people_test: {
            type: "array",
            items: {
              type: "object",
              properties: {
                first_name: {
                  type: "string",
                  title: "First Name",
                },
              },
            },
          },
        },
      };

      const uiSchema: UiSchema = [
        {
          type: "fieldList",
          name: "contact_people_test",
          label: "Contact People",
          children: [],
        },
      ];

      const result = findValidationErrors(
        warnings,
        "/properties/contact_people_test/items/properties/first_name",
        { title: "First Name", type: "string" },
        formSchema,
        uiSchema,
      );

      expect(result).toEqual([
        expect.objectContaining({
          field: "$.contact_people_test[1].first_name",
          htmlField: "contact_people_test[1]--first_name",
          formatted: "First Name is required",
          fieldListLabel: "Contact People",
        }),
        expect.objectContaining({
          field: "$.contact_people_test[2].first_name",
          htmlField: "contact_people_test[2]--first_name",
          formatted: "First Name is required",
          fieldListLabel: "Contact People",
        }),
      ]);
    });

    describe("required field inside a missing nested object", () => {
      const buildFormSchema = (nameTitle?: string): RJSFSchema => ({
        type: "object",
        properties: {
          registrant: {
            type: "object",
            required: ["individual"],
            properties: {
              individual: {
                type: "object",
                ...(nameTitle ? { title: nameTitle } : {}),
                required: ["first_name", "last_name"],
                properties: {
                  first_name: { type: "string", title: "First Name" },
                  last_name: { type: "string", title: "Last Name" },
                },
              },
            },
          },
        },
      });

      const warnings = [
        {
          field: "$.registrant.individual",
          message: "'individual' is a required property",
          type: "required",
          value: null,
        },
      ];

      it("shows only the field title when the parent object has no title", () => {
        const result = findValidationErrors(
          warnings,
          "/properties/registrant/properties/individual/properties/first_name",
          undefined,
          buildFormSchema(),
          [],
        );

        expect(result).toEqual([
          expect.objectContaining({ formatted: "First Name is required" }),
        ]);
      });

      it("keeps the parent title as a prefix when the parent sets one", () => {
        const result = findValidationErrors(
          warnings,
          "/properties/registrant/properties/individual/properties/last_name",
          undefined,
          buildFormSchema("Contact Person"),
          [],
        );

        expect(result).toEqual([
          expect.objectContaining({
            formatted: "Contact Person Last Name is required",
          }),
        ]);
      });
    });

    describe("conditionally required object is missing", () => {
      // Build processFormSchema's output by hand. This file mocks formSchemaProcessors.
      const formSchema: RJSFSchema = {
        type: "object",
        properties: {
          application: {
            type: "object",
            properties: {
              application_type: { type: "string" },
              revision: {
                type: "object",
                properties: {
                  type: { type: "string", title: "Revision Type" },
                  other_specify: { type: "string", title: "Other" },
                },
              },
            },
          },
        },
      };
      const rule = {
        if: { properties: { application_type: { const: "Revision" } } },
        then: {
          required: ["revision"],
          properties: { revision: { required: ["type"] } },
        },
      };
      const revision = { application: { application_type: "Revision" } };

      const warnings = [
        {
          field: "$.application.revision",
          message: "'revision' is a required property",
          type: "required",
          value: null,
        },
      ];
      const revisionTypeWarning = [
        expect.objectContaining({ formatted: "Revision Type is required" }),
      ];

      it.each([
        [
          "required field",
          "type",
          "application",
          revision,
          revisionTypeWarning,
        ],
        ["optional field", "other_specify", "application", revision, []],
        [
          "condition doesn't match",
          "type",
          "application",
          { application: { application_type: "New" } },
          [],
        ],
        [
          "rule keyed by allOf[0]",
          "type",
          "application/allOf[0]",
          revision,
          revisionTypeWarning,
        ],
      ])(
        "shows the warning only when the rule matches and requires the field (%s)",
        (_case, fieldName, ruleKey, formData, expected) => {
          const result = findValidationErrors(
            warnings,
            `/properties/application/properties/revision/properties/${fieldName}`,
            undefined,
            formSchema,
            [],
            { conditionalValidationRules: { [ruleKey]: [rule] }, formData },
          );

          expect(result).toEqual(expected);
        },
      );

      const findRevisionTypeWarnings = (apiWarnings: typeof warnings) =>
        findValidationErrors(
          apiWarnings,
          "/properties/application/properties/revision/properties/type",
          undefined,
          formSchema,
          [],
          {
            // Parse a new copy of the rule. The server parses the schema on every request.
            conditionalValidationRules: {
              application: [JSON.parse(JSON.stringify(rule)) as typeof rule],
            },
            formData: revision,
          },
        );

      afterEach(() => jest.restoreAllMocks());

      it("skips the rule's condition when the parent has no warning", () => {
        const validate = jest.spyOn(Ajv.prototype, "validate");

        findRevisionTypeWarnings([]);

        expect(validate).not.toHaveBeenCalled();
      });

      it("removes each checked condition from Ajv's cache", () => {
        const removeSchema = jest.spyOn(Ajv.prototype, "removeSchema");

        findRevisionTypeWarnings(warnings);
        findRevisionTypeWarnings(warnings);

        expect(removeSchema).toHaveBeenCalledTimes(2);
        expect(removeSchema).toHaveBeenLastCalledWith(rule.if);
      });
    });
  });
});
