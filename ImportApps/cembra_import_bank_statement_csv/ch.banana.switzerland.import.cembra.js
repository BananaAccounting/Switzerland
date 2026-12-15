// Copyright [2026] [Banana.ch SA - Lugano Switzerland]
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

// @id = ch.banana.switzerland.import.cembra
// @api = 1.0
// @pubdate = 2026-12-14
// @publisher = Banana.ch SA
// @description = Cembra - Import account statement .csv (Banana+ Advanced)
// @description.it = Cembra - Importa movimenti .csv (Banana+ Advanced)
// @description.en = Cembra - Import account statement .csv (Banana+ Advanced)
// @description.de = Cembra - Bewegungen importieren .csv (Banana+ Advanced)
// @description.fr = Cembra - Importer mouvements .csv (Banana+ Advanced)
// @doctype = *
// @docproperties =
// @task = import.transactions
// @outputformat = transactions.simple
// @inputdatasource = openfiledialog
// @inputencoding = utf8
// @inputfilefilter = Text files (*.txt *.csv);;All files (*.*)
// @inputfilefilter.de = Text (*.txt *.csv);;Alle Dateien (*.*)
// @inputfilefilter.fr = Texte (*.txt *.csv);;Tous (*.*)
// @inputfilefilter.it = Testo (*.txt *.csv);;Tutti i files (*.*)
// @includejs = import.utilities.js

/**
 * Parse the data and return the data to be imported as a tab separated file.
 */
function exec(string, isTest) {

   var importUtilities = new ImportUtilities(Banana.document);

   if (isTest !== true && !importUtilities.verifyBananaAdvancedVersion())
      return "";

   var transactions = Banana.Converter.csvToArray(string, ',', '"');
   var transactionsData = getFormattedData(transactions, importUtilities);

   // Format 1
   var format1 = new CembraFormat1();
   if (format1.match(transactionsData)) {
      transactions = format1.convert(transactionsData);
      return Banana.Converter.arrayToTsv(transactions);
   }

   importUtilities.getUnknownFormatError();

   return "";
}

/**
 * Cembra Format 1 (credit card)
 * Example:
 * Account number,Credit Card,Booking date,Merchant,Description,Type,Amount (CHF)
 * 123456789,Certo! Mastercard,05-12-2026,Test,Test,Debit,7.50
 * 123456789,Certo! Mastercard,30-11-2026,Cembra,Ihre Zahlung,Credit,3000.00
 *
 * Amounts are always positive: "Debit" (purchases) are expenses,
 * "Credit" (payments to the card, refunds) are income.
 */
function CembraFormat1() {

   /** Return true if the transactions match this format */
   this.match = function (transactionsData) {
      for (var i = 0; i < transactionsData.length; i++) {
         if (this.isTransaction(transactionsData[i]))
            return true;
      }
      return false;
   }

   /** Return true if the row is a transaction (valid date and type) */
   this.isTransaction = function (transaction) {
      return transaction["Date"] && transaction["Date"].match(/^\d{2}-\d{2}-\d{4}$/) &&
         (transaction["Type"] === "Debit" || transaction["Type"] === "Credit");
   }

   /** Convert the transactions to the format to be imported */
   this.convert = function (transactionsData) {
      var transactionsToImport = [];

      for (var i = 0; i < transactionsData.length; i++) {
         if (this.isTransaction(transactionsData[i]))
            transactionsToImport.push(this.mapTransaction(transactionsData[i]));
      }

      // The file starts with the most recent transactions, we reverse the order
      transactionsToImport.reverse();

      // Add header and return
      var header = [["Date", "Doc", "Description", "Income", "Expenses"]];
      return header.concat(transactionsToImport);
   }

   this.mapTransaction = function (transaction) {
      var mappedLine = [];
      var amount = Banana.Converter.toInternalNumberFormat(transaction["Amount"], '.');

      mappedLine.push(Banana.Converter.toInternalDateFormat(transaction["Date"], "dd-mm-yyyy"));
      mappedLine.push("");
      mappedLine.push(getDescription(transaction["Merchant"], transaction["Description"]));
      if (transaction["Type"] === "Credit") {
         mappedLine.push(amount);
         mappedLine.push("");
      } else {
         mappedLine.push("");
         mappedLine.push(amount);
      }

      return mappedLine;
   }
}

/**
 * Join merchant and description, without repeating the same text
 * and without double spaces.
 */
function getDescription(merchant, description) {
   merchant = merchant ? merchant.replace(/\s+/g, " ").trim() : "";
   description = description ? description.replace(/\s+/g, " ").trim() : "";
   if (!merchant || merchant === description)
      return description;
   if (!description)
      return merchant;
   return merchant + ", " + description;
}

/**
 * Convert the rows of the file to objects with standard property names.
 */
function getFormattedData(inData, importUtilities) {
   if (inData.length < 2)
      return [];

   var columns = importUtilities.getHeaderData(inData, 0);
   var rows = importUtilities.getRowData(inData, 1);
   var convertedColumns = convertHeaderEn(columns);
   var form = [];

   if (convertedColumns.length > 0)
      importUtilities.loadForm(form, convertedColumns, rows);

   return form;
}

function convertHeaderEn(columns) {
   var convertedColumns = [];

   for (var i = 0; i < columns.length; i++) {
      switch (columns[i]) {
         case "Booking date":
            convertedColumns[i] = "Date";
            break;
         case "Merchant":
            convertedColumns[i] = "Merchant";
            break;
         case "Description":
            convertedColumns[i] = "Description";
            break;
         case "Type":
            convertedColumns[i] = "Type";
            break;
         case "Amount (CHF)":
            convertedColumns[i] = "Amount";
            break;
         default:
            // Columns not used (Account number, Credit Card)
            convertedColumns[i] = columns[i];
            break;
      }
   }

   if (convertedColumns.indexOf("Date") < 0
      || convertedColumns.indexOf("Merchant") < 0
      || convertedColumns.indexOf("Description") < 0
      || convertedColumns.indexOf("Type") < 0
      || convertedColumns.indexOf("Amount") < 0) {
      return [];
   }

   return convertedColumns;
}
