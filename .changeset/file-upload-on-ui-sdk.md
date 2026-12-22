---
"plus-ds": minor
---

FileUpload is built on ui-sdk's file input. It turns away files of the wrong type, size or number and says which and why, shows a wrong type while it is dragged over, and takes pasted files. Props take ui-sdk's names: `acceptedFormats` is `accept`, `onChange` and `onDrop` are `onValueChange(files, details)`; `onReject`, `maxFiles`, `maxSize`, `minSize`, `validate`, `value` and `defaultValue` are new.
