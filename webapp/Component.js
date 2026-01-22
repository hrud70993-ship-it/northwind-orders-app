sap.ui.define(
  ["sap/suite/ui/generic/template/lib/AppComponent", "sap/m/Button"],
  function (Component, Button) {
    "use strict";

    return Component.extend("northwindordersapp.Component", {
      metadata: {
        manifest: "json",
      },

      /** @type {sap.m.Dialog} */
      oChatDialog: null,

      init: function () {
        Component.prototype.init.apply(this, arguments);
        var self = this;

        // Expose openChatbot to window for HTML button access
        window.northwindApp = {
          openChatbot: function () {
            self.openChatbot();
          },
        };
      },

      /**
       * Opens the chatbot dialog
       * @private
       */
      openChatbot: function () {
        var self = this;

        if (!this.oChatDialog) {
          sap.ui.require(["sap/ui/core/Fragment"], function (Fragment) {
            Fragment.load({
              name: "northwindordersapp.fragments.ChatbotDialog",
              type: "XML",
            }).then(function (oDialog) {
              /** @type {sap.m.Dialog} */
              var dialog = oDialog;
              self.oChatDialog = dialog;
              self.setupChatbotController(dialog);
              dialog.open();
            });
          });
        } else {
          /** @type {sap.m.Dialog} */
          var dialogToOpen = this.oChatDialog;
          dialogToOpen.open();
        }
      },

      /**
       * Sets up the chatbot dialog controller
       * @private
       * @param {sap.m.Dialog} oDialog - The chatbot dialog
       */
      setupChatbotController: function (oDialog) {
        var self = this;

        oDialog.attachBeforeClose(function () {
          // Clear messages on close
          var oMessageBox = sap.ui.getCore().byId("messageBox");
          if (oMessageBox) {
            oMessageBox.destroyItems();
          }
        });
      },
    });
  }
);
