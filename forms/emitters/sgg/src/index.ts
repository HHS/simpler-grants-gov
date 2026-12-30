import * as d from "./decorators.js";

export { $lib } from "./lib.js";
export { $onValidate } from "./validate.js";
export { $onEmit } from "./emitter.js";

export const $decorators = {
  "SimplerForms.Sgg": {
    sync: d.$sync,
    attachment: d.$attachment,
    priority: d.$priority,
    commonModel: d.$commonModel,
    prePopulate: d.$prePopulate,
    postPopulate: d.$postPopulate,
  },
};
