sap.ui.define([
	"sap/ui/core/mvc/ControllerExtension",
	"sap/ui/model/json/JSONModel",
	"sap/m/VBox",
	"sap/m/HBox",
	"sap/m/Text",
	"sap/m/Button",
	"sap/ui/core/library",
	"sap/m/MessageBox"
], function (ControllerExtension, JSONModel, VBox, HBox, Text, Button, coreLib, MessageBox) {
	"use strict";

	return ControllerExtension.extend("northwindordersapp.ext.controller.ListReportExt", {
		// this section allows to extend lifecycle hooks or override public methods of the base controller
		override: {
			/**
			 * Called when the view is initialized
			 */
			onInit: function () {
				// Call the base onInit if it exists
				if (this.base && this.base.onInit) {
					this.base.onInit.apply(this, arguments);
				}
			},

			/**
			 * Hook called after the ListReport is initialized
			 */
			onListReportInitialized: function () {
				// Schedule the total orders display to be added after a short delay
				// to ensure the page structure is fully ready
				setTimeout(function() {
					this.injectOrdersTitle();
					this.addTotalOrdersDisplay();
				this.addAIChatButton();
				this.addOrdersSmartTable();
			}.bind(this), 500);
			
			// Call the base method if it exists
			if (this.base && this.base.onListReportInitialized) {
				this.base.onListReportInitialized.apply(this, arguments);
			}
		}
	},

	/**
	 * Inject Orders title in the list report page
	 * @private
	 */
	injectOrdersTitle: function () {
			var oView = this.getView();
			var i18nModel = oView.getModel("i18n");
			var oResourceBundle = i18nModel ? i18nModel.getResourceBundle() : null;
			
			if (!oResourceBundle) {
				return;
			}
			
			var sListReportTitle = oResourceBundle.getText("listReportTitle") || "Orders";
			
			try {
				var aPages = oView.findAggregatedObjects(true, function(oControl) {
					return oControl.getMetadata && oControl.getMetadata().getName && 
						   oControl.getMetadata().getName() === "sap.m.Page";
				});
				
				if (aPages && aPages.length > 0) {
					var oPage = aPages[0];
					// Set the page title if not already set
					if (!oPage.getTitle || oPage.getTitle() === "") {
						oPage.setTitle(sListReportTitle);
					}
				}
			} catch (e) {
				console.warn("Could not inject Orders title:", e);
			}
		},

		/**
		 * Add AI Chat button to the list report header toolbar
		 * @private
		 */
		addAIChatButton: function () {
			var oView = this.getView();
			var oController = this;
			
			try {
				// Try to find and add button to SmartTable toolbar with retry logic
				var iRetries = 0;
				var iMaxRetries = 5;
				
				var fnAddButton = function() {
					// Find SmartTable controls
					var aSmartTables = oView.findAggregatedObjects(true, function(oControl) {
						return oControl.getMetadata && oControl.getMetadata().getName && 
							   oControl.getMetadata().getName() === "sap.ui.comp.smarttable.SmartTable";
					});
					
					console.log("Attempt " + (iRetries + 1) + ": Found SmartTables for AI button:", aSmartTables ? aSmartTables.length : 0);
					
					if (aSmartTables && aSmartTables.length > 0) {
						// Add button to the first SmartTable (main list report table)
						var oSmartTable = aSmartTables[0];
						var oToolbar = oSmartTable.getToolbar();
						
						console.log("SmartTable toolbar available:", !!oToolbar);
						
						if (oToolbar) {
							// Create AI Chat button
							var oAIChatButton = new Button({
								text: "AI Chat",
								type: "Emphasized",
								icon: "sap-icon://chat",
								press: function() {
									oController.openAIChatDialog();
								},
								class: "sapUiSmallMarginStart"
							});
							
							// Add to the right side of the toolbar
							oToolbar.addContentRight(oAIChatButton);
							console.log("✓ AI Chat button added successfully to list report toolbar");
							return true;
						}
					}
					
					// Retry if toolbar not ready yet
					if (iRetries < iMaxRetries) {
						iRetries++;
						console.log("Retrying button addition in 500ms...");
						setTimeout(fnAddButton, 500);
					} else {
						console.warn("Could not add AI Chat button after " + iMaxRetries + " retries");
					}
				};
				
				// Start the button addition process
				fnAddButton();
				
			} catch (e) {
				console.error("Error adding AI Chat button:", e);
			}
		},

		/**
		 * Open AI Chat dialog
		 * @private
		 */
		openAIChatDialog: function () {
			var oComponent = this.getOwnerComponent();
			if (oComponent && oComponent.openChatbot) {
				oComponent.openChatbot();
				console.log("AI Chat dialog opened");
			} else {
				console.warn("openChatbot method not available on component");
			}
		},

		/**
		 * Add Total Orders display to the header area
		 * @private
		 */
		addTotalOrdersDisplay: function () {
			var oController = this;
			var oView = this.getView();
			
			// Get the model and count total orders
			var oModel = oView.getModel();
			
			if (oModel) {
				oModel.read("/Orders", {
					async: true,
					urlParameters: {
						"$top": 1,
						"$inlinecount": "allpages"
					},
					success: function (oData) {
						var iTotalOrders = parseInt(oData.__count) || 0;
						console.log("Total orders fetched:", iTotalOrders);
						
						// Create a local model for the total orders
						var oLocalModel = new JSONModel({
							totalOrders: iTotalOrders
						});
						
						oView.setModel(oLocalModel, "totalOrdersModel");
						
						// Try to add the info to the SmartTable toolbar
						oController.addTotalOrdersToToolbar(iTotalOrders);
						
						// Also try the header approach
						oController.injectTotalOrdersInfo(iTotalOrders);
					},
					error: function (oError) {
						console.error("Error fetching total orders count:", oError);
					}
				});
			} else {
				console.warn("No OData model found");
			}
		},

		/**
		 * Add total orders count to SmartTable toolbar
		 * @param {number} iTotalOrders - The total number of orders
		 * @private
		 */
		addTotalOrdersToToolbar: function (iTotalOrders) {
			var oView = this.getView();
			var oController = this;
			
			try {
				// Find SmartTable controls
				var aSmartTables = oView.findAggregatedObjects(true, function(oControl) {
					return oControl.getMetadata && oControl.getMetadata().getName && 
						   oControl.getMetadata().getName() === "sap.ui.comp.smarttable.SmartTable";
				});
				
				console.log("Found SmartTables:", aSmartTables ? aSmartTables.length : 0);
				
				if (aSmartTables && aSmartTables.length > 0) {
					// Add count text and delete button to the first SmartTable (main list report table)
					var oSmartTable = aSmartTables[0];
					var oToolbar = oSmartTable.getToolbar();
					
					console.log("SmartTable toolbar exists:", !!oToolbar);
					
					if (oToolbar) {
						// Create count text
						var oCountText = new Text({
							text: "Total Orders: " + iTotalOrders,
							class: "sapUiBold sapUiSmallMarginStart sapUiSmallMarginEnd"
						});
						oToolbar.insertContent(oCountText, 0);
						console.log("Total orders count added to left side of toolbar");
						
						// Create delete button
						var oDeleteButton = new Button({
							text: "Delete Order",
							type: "Reject",
							icon: "sap-icon://delete",
							press: function() {
								oController.handleDeleteOrder(oSmartTable);
							},
							class: "sapUiSmallMarginStart"
						});
						oToolbar.insertContent(oDeleteButton, 1);
						console.log("Delete button added to toolbar");
					}
				}
			} catch (e) {
				console.error("Error adding total orders and delete button to toolbar:", e);
			}
		},

		/**
		 * Handle delete of selected order(s)
		 * @param {object} oSmartTable - The SmartTable reference
		 * @private
		 */
		handleDeleteOrder: function (oSmartTable) {
			var oTable = oSmartTable.getTable();
			if (!oTable) {
				MessageBox.warning("No table data available");
				return;
			}
			
			// Get selected items
			var aSelectedItems = oTable.getSelectedItems();
			if (aSelectedItems.length === 0) {
				MessageBox.information("Please select an order to delete");
				return;
			}
			
			// Confirm deletion
			var iSelectedCount = aSelectedItems.length;
			MessageBox.confirm(
				"Are you sure you want to delete " + iSelectedCount + " order(s)?",
				{
					onClose: function(sAction) {
						if (sAction === MessageBox.Action.OK) {
							this._deleteSelectedOrders(aSelectedItems, oSmartTable);
						}
					}.bind(this)
				}
			);
		},

		/**
		 * Delete selected orders from the backend
		 * @param {array} aSelectedItems - Array of selected items
		 * @param {object} oSmartTable - The SmartTable reference
		 * @private
		 */
		_deleteSelectedOrders: function (aSelectedItems, oSmartTable) {
			var oView = this.getView();
			var oModel = oView.getModel();
			var oController = this;
			var iDeletedCount = 0;
			
			// Delete each selected item
			aSelectedItems.forEach(function(oItem) {
				var oContext = oItem.getBindingContext();
				var sPath = oContext.getPath();
				
				oModel.remove(sPath, {
					success: function() {
						iDeletedCount++;
						console.log("Order deleted successfully. Count: " + iDeletedCount);
						
						// If all deletions are complete, refresh the table
						if (iDeletedCount === aSelectedItems.length) {
							oSmartTable.rebindTable(true);
							MessageBox.success("Successfully deleted " + iDeletedCount + " order(s)");
						}
					},
					error: function(oError) {
						console.error("Error deleting order:", oError);
						MessageBox.error("Error deleting order. Please try again.");
					}
				});
			});
		},

		/**
		 * Inject the Total Orders info into the page header
		 * @param {number} iTotalOrders - The total number of orders
		 * @private
		 */
		injectTotalOrdersInfo: function (iTotalOrders) {
			var oView = this.getView();
			
			// Create a container for the total orders display
			var oTotalOrdersBox = new HBox({
				alignItems: "Center",
				justifyContent: "Start",
				class: "northwindTotalOrdersHeader"
			}).addItem(
				new VBox({
					alignItems: "Start"
				}).addItem(
					new Text({
						text: oView.getModel("i18n").getResourceBundle().getText("totalOrdersTitle"),
						class: "northwindTotalOrdersLabel"
					})
				).addItem(
					new Text({
						text: iTotalOrders.toString(),
						class: "northwindTotalOrdersValue"
					})
				)
			);
			
			// Try to find the ListReport page and add the header
			try {
				var aPages = oView.findAggregatedObjects(true, function(oControl) {
					return oControl.getMetadata && oControl.getMetadata().getName && 
						   oControl.getMetadata().getName() === "sap.m.Page";
				});
				
				console.log("Found pages:", aPages ? aPages.length : 0);
				
				if (aPages && aPages.length > 0) {
					var oPage = aPages[0];
					// Add to header content
					if (oPage.getHeaderContent) {
						oPage.addHeaderContent(oTotalOrdersBox);
						console.log("Total orders header content added");
					}
					
					// Also add total orders count in the subheader
					if (oPage.getSubHeader) {
						var oSubHeader = oPage.getSubHeader();
						if (oSubHeader) {
							var oCountText = new Text({
								text: "Total Orders: " + iTotalOrders,
								class: "sapUiSmallMarginStart sapUiBold"
							});
							// Add to the subheader content
							oSubHeader.addContentRight(oCountText);
							console.log("Total orders subheader text added");
						}
					}
				}
			} catch (e) {
				console.warn("Could not inject Total Orders header:", e);
			}
		},

		/**
		 * Add Orders SmartTable above the list report
		 * @private
		 */
		addOrdersSmartTable: function () {
			var oController = this;
			var oView = this.getView();
			
			// Get the total orders count from the totalOrdersModel
			var oTotalOrdersModel = oView.getModel("totalOrdersModel");
			var iTotalOrders = oTotalOrdersModel ? oTotalOrdersModel.getProperty("/totalOrders") : 0;
			
			// Create a model for the fragment with the orders count in title format
			var oOrdersModel = new JSONModel({
				title: "Orders (" + iTotalOrders + ")"
			});
			oView.setModel(oOrdersModel, "ordersModel");
			
			try {
				// Load the fragment and add it to the content area
				sap.ui.require(["sap/ui/core/Fragment"], function(Fragment) {
					Fragment.load({
						name: "northwindordersapp.ext.view.OrdersListFragment",
						controller: oController
					}).then(function(oFragment) {
						// Find the content area and prepend the fragment
						var aPages = oView.findAggregatedObjects(true, function(oControl) {
							return oControl.getMetadata && oControl.getMetadata().getName && 
								   oControl.getMetadata().getName() === "sap.m.Page";
						});
						
						if (aPages && aPages.length > 0) {
							var oPage = aPages[0];
							// Get the content aggregation and insert fragment at the beginning
							var oContent = oPage.getContent();
							if (oContent && oContent.length > 0) {
								// Insert before the existing list report table
								oPage.insertContent(oFragment, 0);
								console.log("Orders SmartTable injected with count: " + iTotalOrders);
							}
						}
					}).catch(function(oError) {
						console.error("Error loading OrdersListFragment:", oError);
					});
				});
			} catch (e) {
				console.warn("Could not inject Orders SmartTable:", e);
			}
		}
	});
});
