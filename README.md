# Touchpoint

Built by Kavya Pandey-Tiwari

## Start locally

Open index.html in a modern browser. Keep the folder together. No build, login, credentials or external assets are required. If Chrome blocks direct access to Documents, open Terminal in this folder and run `node serve.cjs` using an existing Node installation. On Kavya's Mac the existing Node executable is also available as `/Applications/ChatGPT.app/Contents/Resources/node`. Open the printed 127.0.0.1 URL. Stop with Control-C. Only this app's four static assets are served. The server has no upload or storage endpoint.

Start with synthetic demo data. Choose Settings before Import CSV. A successful import replaces the current dataset. Reload or Reset demo clears tab state including settings, imported records, edits and scenarios. The app uses no database, local storage, analytics or sync. The browser reads selected files in memory. Keep source CSVs, settings and reports outside the project and source control. Browser downloads remain on your device after reset. Use a trusted browser and avoid extensions that can read page content.

## Transfer workflow settings to another device

1. Open Settings, edit the fields and select Apply settings. Calculations update immediately. Header and stage mappings take effect on the next CSV load.
2. Reopen Settings and choose Export settings JSON. Only the visible configuration fields plus product and schema version are saved. Review company-specific labels before sharing. Never put customer details in these fields.
3. Move the clean application folder and its settings JSON separately through an approved transfer method. On the destination device open the same app and use Settings → Import settings JSON. The file applies immediately after validation. Review Settings, then load your CSV locally on that device. No other files are needed to transfer preferences.
4. Use one file per app. The importer checks product, version 1, allowed fields, types, ranges and label conflicts. Maximum 16 KB. It rejects incompatible files. Choose the currency before loading data. Changing currency with imported data requires resetting first. Labels do not convert money.

Settings exclude records, filenames, report values, active views, filters, selected comparisons, budget transfers and individual journey edits. The file is plain text. Nothing transfers automatically.

## CSV conventions

Up to 5 MB per file. Use UTF-8 or BOM-marked UTF-16LE with comma, tab or semicolon separators. Quote embedded separators or newlines and double internal quotes. Use unique English headers. Matching ignores case, punctuation and spaces using ASCII letters and digits. Configured names take priority over built-in aliases. Use distinct names and check the totals after mapping.

Use nonnegative values up to 10¹², whole counts, decimal points and one currency. Use plain amounts. Quoted thousands separators and a leading dollar sign are accepted on money fields. Missing required values, malformed rows or invalid numbers reject the batch. Fix the indicated field or record and reload the complete file. Record numbers count nonblank data rows after the header. Extra columns are ignored. No spreadsheet files, automated connectors or currency conversion. Large numbers of distinct groups may slow rendering.

## Verification

Tested with synthetic files in headless Chrome at 1440 × 950 and 375 × 950. Checks covered navigation, page width, budget controls, invalid imports, settings export, reload and reimport, and rejection of wrong app, version, invalid range and extra fields. For a quick regression check, change a setting, export it, reload and import it again. Check the restored value and verify the JSON contains no record data. Other browsers, physical devices and assistive technologies were not independently certified.

## Explore and import

Choose B2B SaaS, E-commerce or Enterprise. Changing a preset replaces edits. Edit the deal and cycle, then leave the field to apply. Cycle changes rescale day positions with whole-day rounding. Drag cards or use the earlier/later buttons to swap channels between day slots. Edit touch changes name, day, allocated cost or relative custom weight. Editing day sorts the journey. Use Add touch and remove to change length. At least one touch must remain.

One row represents one interaction. Repeat the deal value and cycle consistently for each Journey ID. Use a different ID per deal. Rows are sorted by Day from 1 through Cycle Days (maximum 36500), with ties kept in file order. Use allocated costs for each interaction, including repeated channels. Missing cost is invalid. Enter zero only for a known zero. Settings allows all six headers to be renamed.

```csv
Journey ID,Channel,Day,Cycle Days,Deal Value,Cost
demo,Search,1,8,300,25
demo,Email,8,8,300,10
```

Select a journey in Simulator. All journeys and Budget combine every loaded deal. Choose two models and inspect channel bars or expand attributed ROAS. Names group exactly. ROAS divides allocated credit by channel cost. A dash indicates zero cost. A converted-only sample omits non-converting spend, so these ratios may overstate overall performance. Budget moves a percentage between two positive-cost channels and applies their historical attributed ROAS under each model. Neither model estimates incremental revenue.

## Model rules

- First-touch and last-touch assign the whole deal to one end, ignoring intervening work.
- Linear splits equally, so repeated contacts can dominate.
- Time decay halves credit for each half-life before close, then normalizes. Default 7 days. Earlier discovery can be understated. Moving close alone cancels out after normalization.
- U-shaped gives each endpoint 40% by default. The middle shares the rest. Two touches split evenly.
- W-shaped assigns 30% each to first, an interior milestone and last. Other touches share the rest. Three or fewer split evenly. Choose the milestone slot in Simulator with W-shaped selected. It defaults to the earlier middle position. Recheck the slot after edits. A position is only a proxy for actual qualification.
- Custom weighted normalizes each touch's weight. All zero falls back to equal shares. Personal preferences can bias the result.

One touch always receives the entire deal. Settings saves decay half-life and U/W percentages. Individual touch weights and milestone slots belong to the journey and never enter settings files. Calculations retain floating-point precision until display. Rounded amounts can differ by cents. Use controlled experiments to measure causality.

Synthetic checks included all seven models across one to nine touches, conservation of deal value, expected two-touch allocations, configurable U/W shares, preset changes, drag and button reordering, add/remove, deal and cycle changes, multi-journey totals and invalid day handling. For the example above Search receives 300 under first-touch, zero under last-touch, 150 under linear and 100 under default decay.
