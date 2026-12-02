export const dxfTroubleshooting = `
Start with a copy of the unopened file. The browser viewer is read-only and shows supported 2D model-space geometry. Commands below run in desktop CADCraft or in the CLI where indicated. Use the [online editor](/online) for browser editing, and keep the original while diagnosing an import.

### 1. The file extension does not match the contents

Use \`cadcraft-cli info "drawing.dxf"\` to try reading the file and inspect its format. Check the actual suffix and the opening bytes first. A PDF begins with a PDF signature, a DWG can start with a revision code such as AC1032, and an archive may contain the drawing. An ASCII DXF starts with group-code pairs. A binary DXF has a recognizable signature. Rename only when the suffix is wrong and you already know the real format. Extract archives before opening and ask for an actual DXF export when the sender supplied another type.

### 2. The DXF revision or encoding is outside the supported range

Check the header’s ACADVER against the table above. ASCII R12 through 2018 and binary R13 through 2018 are supported here. A binary R12 copy is outside that range even if it has a DXF suffix. In the authoring application, use \`SAVEAS\` and select a supported revision and encoding. Ask for ASCII if the receiver has older software that needs it. Keep a separate copy. If you choose an older format, compare representative text, dimensions and block instances because the saved revision can affect what gets retained.

### 3. The export is incomplete or the file is damaged

Compare the byte size with the sender’s copy and download the file again if it was transferred incompletely. If desktop CADCraft can attempt recovery, run \`RECOVER\` on the copy, then inspect the report and the geometry it restored. For a drawing that already opens, \`AUDIT\` can help find problems in the open document. Save the result under a different name. Geometry omitted by a broken export may still need a new file from the sender. Check a known feature before relying on the recovered copy.

### 4. The browser hits a file or rendering limit

Check the input limit shown above and try a known-good small DXF in the same browser. If the small drawing opens but the project does not, try \`OPEN\` in desktop CADCraft or \`cadcraft-cli info "drawing.dxf"\` locally. A file can be structurally valid and still exceed what the browser can preview. If you only need one detail, ask the sender for a lighter export of that area. If small files also fail, try a current desktop browser with working WebAssembly and WebGL2.

### 5. The drawing loaded outside the visible area

Use **Fit drawing** in the viewer or \`ZOOM E\` in the editor to fit the drawing extents. If the part looks like a speck, zoom near its expected coordinates and check for stray points or distant objects. Survey and coordinated model files can legitimately sit far from the origin. Avoid moving the design without checking its coordinate requirements. The goal is to establish whether the contents loaded successfully so you can distinguish a display problem from a read failure.

### 6. The geometry is hidden or only in paper space

Open the file in desktop CADCraft and use \`LAYER\` to check layers that are off or frozen. Switch from model space to the intended layout if the main geometry appears only on a sheet. Viewports can use their own visibility settings, so inspect the sheet separately from the model. This browser viewer focuses on model space. For a recipient who needs only the layout appearance, send a PDF proof alongside the editable DXF and state which layout it represents.

### 7. A font or external reference is missing

Inspect references with \`XREF\` in desktop CADCraft. Ask the sender to include referenced drawing files when they are needed, or supply a self-contained export. For missing lettering, use \`SETVAR FONTALT\` in the editor or desktop app to test a substitute font and review the line breaks. Missing fonts can change the appearance even when the geometry loads. Compare against the sender’s PDF, especially for symbols, dimensions and field labels that carry meaning.

### 8. The file uses objects the viewer cannot render

Run \`cadcraft-cli info "drawing.dxf"\` and inspect warnings or skipped records, then check the visible drawing. A read can succeed while a custom entity or proxy is missing. Compare a known part of the file against a PDF from the authoring application. If the missing objects matter, ask for a DXF export with standard geometry or a separate representation of those objects. Confirm measurements and appearance after reopening the new file before exchanging it with a teammate.

For the basic read and inspection sequence, see [Open a DXF File in CADCraft](/tutorials/dxf-open).
`;
