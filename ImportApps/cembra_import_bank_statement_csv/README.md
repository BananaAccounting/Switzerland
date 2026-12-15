# Cembra - Import account statement .csv (Banana+ Advanced)

Extension id: `ch.banana.switzerland.import.cembra`

Imports the transactions of a Cembra credit card (e.g. Certo! Mastercard) exported in .csv format.

## Format 1 (2026-12-14)

UTF-8 (with BOM), comma separated, header in English, dates `dd-mm-yyyy`, amounts always positive:

```
Account number,Credit Card,Booking date,Merchant,Description,Type,Amount (CHF)
123456789,Certo! Mastercard,05-12-2026,Test,Test,Debit,7.50
123456789,Certo! Mastercard,30-11-2026,Cembra,Ihre Zahlung,Credit,3000.00
```

Mapping:
- `Booking date` → Date
- `Merchant` + `Description` → Description (`Merchant, Description`; only one if they are equal or one is empty;
  repeated spaces are reduced to one)
- `Type` = `Debit` (purchases) → Expenses; `Type` = `Credit` (payments to the card, refunds) → Income
- Doc is left empty; `Account number` and `Credit Card` are not imported.

The file lists the most recent transactions first and is not strictly sorted: the rows are sorted by date (oldest first).

## Documentation

`doc/cembra_en.html`, `doc/cembra_it.html`, `doc/cembra_de.html`, `doc/cembra_fr.html`: page body for the documentation
on banana.ch (to copy and paste). `doc/index.html` shows the four versions for a preview.

## Test

`test/ch.banana.switzerland.import.cembra.test.js` with `test/testcases/csv_cembra_example_format1_en_20261214.csv` and
`csv_cembra_example_format1_spaces_en_20261214.csv` (same rows with double spaces).

## Changes

- 2026-12-14: first version (format 1).
- 2026-12-14: double spaces removed from descriptions; titles as the UBS extension (EN "Import account statement").
