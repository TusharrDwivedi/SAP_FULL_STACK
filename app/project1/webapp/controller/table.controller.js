
sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/m/MessageBox",
    "sap/m/Dialog",
    "sap/m/Button",
    "sap/m/Toolbar",
    "sap/m/ToolbarSpacer",
    "sap/m/Title",
    "sap/ui/layout/form/SimpleForm",
    "sap/m/Label",
    "sap/m/Text",
    "sap/m/ObjectStatus",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator"
], function (
    Controller, MessageBox, Dialog, Button, Toolbar, ToolbarSpacer, Title,
    SimpleForm, Label, Text, ObjectStatus, Filter, FilterOperator
) {
    "use strict";

    return Controller.extend("project1.controller.admin", {
        onInit: function () {},

        onToggleSideNav: function () {
            var oSideNavigation = this.byId("sideNavigation");
            if (oSideNavigation) {
                oSideNavigation.setExpanded(!oSideNavigation.getExpanded());
            }
        },

        onSearchVendor: function (oEvent) {
            var sQuery = oEvent.getParameter("newValue");
            var oTable = this.byId("vendorsTable");
            if (!oTable) { return; }

            var oBinding = oTable.getBinding("items");
            if (!oBinding) { return; }

            if (!sQuery) {
                oBinding.filter([]);
                return;
            }

            oBinding.filter([
                new Filter({
                    filters: [
                        new Filter("vendorName",  FilterOperator.Contains, sQuery),
                        new Filter("email",       FilterOperator.Contains, sQuery),
                        new Filter("companyName", FilterOperator.Contains, sQuery)
                    ],
                    and: false
                })
            ]);
        },

        // ✅ Item press always provides listItem; get a valid context with fallback + logs
        

onVendorItemPress: function (oEvent) {
  const oItem = oEvent.getParameter("listItem");
  const oCtx = oItem.getBindingContext() || oItem.getBindingContext("odata");
  const oObj = oCtx?.getObject();

  // Read GUID (ID) robustly
  const sVendorId = oObj?.ID || oCtx?.getProperty("ID");
  if (!sVendorId) {
    sap.m.MessageBox.error("Vendor ID not found.");
    return;
  }

  this.getOwnerComponent().getRouter().navTo("vendordetail", { id: sVendorId });
},

        formatDate: function (sDate) {
            return sDate ? new Date(sDate).toLocaleDateString() : "";
        },

        
// Approve handler

onApproveVendor: function (oEvent) {
    this._updateVendorStatus(oEvent, "Approved");
},

onRejectVendor: function (oEvent) {
    this._updateVendorStatus(oEvent, "Denied");
},

_updateVendorStatus: function (oEvent, sNewStatus) {
    // 1) Resolve the row context (default or named model)
    var oBtn = oEvent.getSource();
    var oContext = oBtn.getBindingContext() || oBtn.getBindingContext("odata");
    if (!oContext) {
        sap.m.MessageBox.error("No data context found for the selected row.");
        return;
    }

    var oModel = oContext.getModel();
    if (!oModel) {
        sap.m.MessageBox.error("Data model not found.");
        return;
    }

    // 2) Ask the binding which update group it uses (so we submit the right batch)
    //    Table -> items binding is the one that created the row context
    var oTable = this.byId("vendorsTable");
    var oItemsBinding = oTable && oTable.getBinding("items");
    var sGroupId = "default"; // safe default
    if (oItemsBinding && oItemsBinding.getUpdateGroupId) {
        sGroupId = oItemsBinding.getUpdateGroupId() || sGroupId;
    }
    // If you configured a specific updateGroupId in manifest or binding, it will be picked here.

    // 3) In some configurations you should request edit before changing properties
    //    (helps with ETag/concurrency and ensures PATCH is queued properly)
    Promise.resolve(oContext.requestEdit && oContext.requestEdit()).then(function () {
        // 4) Set the new status
        oContext.setProperty("status", sNewStatus);

        // 5) Submit the batch for the detected group
        if (oModel.submitBatch) {
            return oModel.submitBatch(sGroupId);
        } else if (oModel.refresh) {
            // Fallback if not batching
            oModel.refresh();
            return Promise.resolve();
        }
        return Promise.resolve();
    }.bind(this)).then(function () {
        sap.m.MessageToast.show("Status updated to " + sNewStatus);
        // Refresh the table so cells render the new value
        if (oItemsBinding && oItemsBinding.refresh) { oItemsBinding.refresh(); }

        // Notify dashboard (if you use EventBus there)
        var oBus = sap.ui.getCore().getEventBus();
        oBus.publish("vendor", "updated");
    }.bind(this)).catch(function (err) {
        // Helpful diagnostics
        var sMsg = (err && err.message) ? err.message : String(err);
        sap.m.MessageBox.error("Failed to update status: " + sMsg);
        /* eslint-disable no-console */
        console.error("[StatusUpdate] groupId:", sGroupId);
        console.error("[StatusUpdate] ctx path:", oContext.getPath());
        console.error("[StatusUpdate] error:", err);
        /* eslint-enable no-console */
    });

},
admindashboard:function(){
   var oRouter = sap.ui.core.UIComponent.getRouterFor(this);
      oRouter.navTo("admin"); 
},

openList : function(){
    var oRouter = sap.ui.core.UIComponent.getRouterFor(this);
            oRouter.navTo("table");

},
onlogout:function(){
   var oRouter = sap.ui.core.UIComponent.getRouterFor(this);
      oRouter.navTo("RouteView1"); 
}

    });
});
