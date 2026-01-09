sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/m/MessageToast",
    "sap/m/MessageBox",
], function (Controller, MessageToast, MessageBox) {
    "use strict";

    return Controller.extend("project1.controller.dashboard", {
        
onInit: function () {
  const oRouter = this.getOwnerComponent().getRouter();
  oRouter.getRoute("dashboard").attachPatternMatched(this._onRouteMatched, this);

  sap.ui.getCore().getEventBus().subscribe("vendor", "updated", this._onVendorUpdated, this);

  const sUserId = window.sessionStorage.getItem("loggedUserId");
  const oUserModel = new sap.ui.model.json.JSONModel({ name: "Admin User" });
  this.getView().setModel(oUserModel, "userModel");

  if (sUserId) {
    const oModel   = this.getOwnerComponent().getModel();
    const oBinding = oModel.bindContext(`/userdetails('${sUserId}')`);
    oBinding.requestObject()
      .then(function (oObj) {
        if (oObj && oObj.name) {
          oUserModel.setProperty("/name", oObj.name);
        }
      }.bind(this))
      .catch(function (err) {
        console.error(err);
      });
  }},

        _onVendorUpdated: function () {
            // Reapply filter and refresh the binding so status changes are visible
            var oTable = this.byId("_IDGenTable");
            var oBinding = oTable && oTable.getBinding("items");
            if (!oBinding) { return; }

            // Preserve current filter (createdBy_ID for loggedUser)
            var sUserId = window.sessionStorage.getItem("loggedUserId");
            var aFilters = [];
            if (sUserId) {
                aFilters.push(new sap.ui.model.Filter("createdBy_ID", sap.ui.model.FilterOperator.EQ, sUserId));
            }
            oBinding.filter(aFilters);
            if (oBinding.refresh) { oBinding.refresh(); }
        },


        onToggleSideNav: function () {
            var oToolPage = this.byId("toolPage");
            var bExpanded = oToolPage.getSideExpanded();
            oToolPage.setSideExpanded(!bExpanded);
        },
        _onRouteMatched() {
            const oTable = this.byId("_IDGenTable");
            const oTable2  =  this.byId("bankAccountsTable")
            const oTable3  =  this.byId("taxIdsTable")

            // Get logged-in user ID from sessionStorage
            const sUserId = window.sessionStorage.getItem("loggedUserId");

            if (sUserId) {
                const oFilter = new sap.ui.model.Filter("createdBy_ID", sap.ui.model.FilterOperator.EQ, sUserId);
                const oFilter2 = new sap.ui.model.Filter("createdBy_ID", sap.ui.model.FilterOperator.EQ, sUserId);
                const oFilter3 = new sap.ui.model.Filter("createdBy_ID", sap.ui.model.FilterOperator.EQ, sUserId);

                const oBinding = oTable.getBinding("items");
                const oBinding2 = oTable2.getBinding("items");
                const oBinding3 = oTable3.getBinding("items");
                
                if (oBinding) {
                    oBinding.filter([oFilter]);
                }
                if(oBinding2){
                  oBinding2.filter([oFilter2]);
                }
                if(oBinding3){
                  oBinding3.filter([oFilter3]);
                }

            } else {
                sap.m.MessageBox.error("User session not found. Please log in again.");
            }
        },


        onCollapseExpandPress: function () {
            const oSideNavigation = this.byId("_IDGenSideNavigation"), // ✅ Correct ID
                bExpanded = oSideNavigation.getExpanded();

            oSideNavigation.setExpanded(!bExpanded);
        },

        onForm: function () {
            var oRouter = sap.ui.core.UIComponent.getRouterFor(this);
            oRouter.navTo("form");
        },

        /** =========================
         * UPDATE BUTTON FUNCTIONALITY
         * ========================= */

        onUpdateForm: function (oEvent) {
            const oItem = oEvent.getParameter("listItem") // simpler & robust
            const oContext = oItem.getBindingContext();

            if (!this._pUpdateDialog) {
                this._pUpdateDialog = sap.ui.core.Fragment.load({
                    name: "project1.view.updateVendor", // path to your fragment
                    controller: this
                }).then(function (oDialog) {
                    this.getView().addDependent(oDialog);
                    return oDialog;
                }.bind(this));
            }

            this._pUpdateDialog.then(function (oDialog) {
                // Bind dialog to the selected row's context (OData V4; two-way by default)
                oDialog.bindElement({
                    path: oContext.getPath(),
                    parameters: { $$updateGroupId: "$auto" } // optional; use "$auto" unless you configured a custom group
                });
                oDialog.open();
            }.bind(this));
        },

        onSaveVendor: function () {
            const oModel = this.getView().getModel();

            if (!oModel.hasPendingChanges()) {
                sap.m.MessageToast.show("No changes to save.");
                return;
            }

            // Use the default V4 group
            oModel.submitBatch("$auto")
                .then(function () {
                    sap.m.MessageToast.show("Vendor updated successfully");
                    this._pUpdateDialog.then(function (oDialog) { oDialog.close(); });
                }.bind(this))
                .catch(function (err) {
                    sap.m.MessageBox.error("Update failed: " + (err && err.message ? err.message : err));
                });
        },

        onCancelUpdate: function () {
            // Optionally revert unsaved changes
            const oModel = this.getView().getModel();
            if (oModel.hasPendingChanges()) {
                oModel.resetChanges(); // reverts edits in the bound context
            }
            this._pUpdateDialog.then(function (oDialog) { oDialog.close(); });
        },

        /** =========================
         * DELETE BUTTON FUNCTIONALITY
         * ========================= */
        onDeleteForm: function (oEvent) {
            const oContext = oEvent.getSource().getParent().getParent().getBindingContext();

            MessageBox.confirm("Are you sure you want to delete this vendor?", {
                title: "Confirm Deletion",
                actions: [MessageBox.Action.YES, MessageBox.Action.NO],
                onClose: function (oAction) {
                    if (oAction === MessageBox.Action.YES) {
                        oContext.delete("$auto").then(() => {
                            MessageToast.show("Vendor deleted successfully");
                        }).catch((err) => {
                            MessageBox.error("Delete failed: " + err.message);
                        });
                    }
                }
            });
        },
        onLogout: function () {
            var oRouter = sap.ui.core.UIComponent.getRouterFor(this);
            oRouter.navTo("RouteView1"); // Make sure "login" is a valid route name
        },

        // fragment for acount

        
onaddacount: async function () {
  const oView = this.getView();

  // Create the dialog once and reuse
  if (!this._oAccDialog) {
    this._oAccDialog = new sap.m.Dialog({
      title: "New Account",
      contentWidth: "600px",
      contentHeight: "auto",
      beginButton: new sap.m.Button({
        text: "Save",
        type: "Emphasized",
        press: this._saveAccount.bind(this)
      }),
      endButton: new sap.m.Button({
        text: "Cancel",
        press: () => this._oAccDialog.close()
      })
    });
    oView.addDependent(this._oAccDialog);

    //  FIX: Fragment.load expects an options object + correct module name
    // Module name MUST match file path (no .fragment.xml suffix)
    const oFragContent = await sap.ui.core.Fragment.load({
      id: oView.getId(),                         // ensure unique IDs inside fragment
      name: "project1.view.bankaccount", // <-- adjust to your real path
      type: "XML",
      controller: this
    });
    this._oAccDialog.addContent(oFragContent);
  }

  // Clear previous values (since fragment has no bindings)
  const byFrag = (id) => sap.ui.core.Fragment.byId(oView.getId(), id);

  ["inpAccountholde","inpAccountNumber","inpIFSC","inpBankName","inpCreatedBy"].forEach(id => {
    const ctrl = byFrag(id);
    if (ctrl && ctrl.setValue) ctrl.setValue("");
  });

  const selType   = byFrag("selAccountType"); if (selType?.setSelectedKey)  selType.setSelectedKey("");
  const selStatus = byFrag("selStatus");      if (selStatus?.setSelectedKey) selStatus.setSelectedKey("");
  const dtp       = byFrag("dtpCreatedAt");   if (dtp?.setValue)            dtp.setValue("");

  this._oAccDialog.open();
},

// Reads values from the fragment controls and creates the record via OData V4

_saveAccount: async function () {
  const sViewId = this.getView().getId(); // FIX: call getId(), don't store function
  const byFrag  = (id) => sap.ui.core.Fragment.byId(sViewId, id);

  // Read values directly from controls (no bindings)
  const Accountholde   = byFrag("inpAccountholde")?.getValue?.().trim() || "";
  const accountNumber  = byFrag("inpAccountNumber")?.getValue?.().trim() || "";
  const ifsc           = byFrag("inpIFSC")?.getValue?.().trim() || "";
  const bankName       = byFrag("inpBankName")?.getValue?.().trim() || "";
  const accountType    = byFrag("selAccountType")?.getSelectedKey?.() || "";
  const status         = byFrag("selStatus")?.getSelectedKey?.() || "";
  const createdAt      = byFrag("dtpCreatedAt")?.getValue?.() || "";     // ISO if valueFormat set

  const errs = [];
  if (!Accountholde)  errs.push("Account Holder is required.");
  if (!accountNumber) errs.push("Account Number is required.");
  if (!ifsc)          errs.push("IFSC is required.");
  if (!bankName)      errs.push("Bank Name is required.");
  if (!accountType)   errs.push("Account Type is required.");
  if (!status)        errs.push("Status is required.");
  if (errs.length) {
    sap.m.MessageBox.error("Please fix the following:\n\n" + errs.join("\n"));
    return;
  }

  const payload = {
    ID: this._uuid(),
    Accountholde,
    accountNumber,
    ifsc,
    bankName,
    accountType,
    status,
    createdAt: createdAt || new Date().toISOString(),
    createdBy_ID: window.sessionStorage.getItem("loggedUserId") || undefined
  };

  try {
    const oModel = this.getView().getModel(); // OData V4
    const oCtx   = oModel.bindList("/Accounts").create(payload);
    await oCtx.created();
    sap.m.MessageToast.show("Account created successfully.");
    this._oAccDialog.close();
  } catch (e) {
    sap.m.MessageBox.error("Failed to create account: " + (e.message || e));
  }
},


// Simple UUID generator (fallback if environment lacks crypto.randomUUID)
_uuid: function () {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
    const r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
},

//fragment for taxid


/**
 * Press handler on tnt:NavigationListItem:
 * <tnt:NavigationListItem text="TaxID" press="onaddtax" ... />
 */


onaddtax: async function () {
  const oView = this.getView();

  if (!this._oTaxDialog) {
    this._oTaxDialog = new sap.m.Dialog({
      title: "Add Tax ID",
      contentWidth: "600px",
      contentHeight: "auto",
      beginButton: new sap.m.Button({
        text: "Save",
        type: "Emphasized",
        press: this._saveTax.bind(this)
      }),
      endButton: new sap.m.Button({
        text: "Cancel",
        press: () => this._oTaxDialog.close()
      })
    });
    oView.addDependent(this._oTaxDialog);

    // Load the fragment once and add to dialog content
    const oFragContent = await sap.ui.core.Fragment.load({
      id: oView.getId(),                 // prefix to keep IDs unique
      name: "project1.view.tax", 
      type: "XML",
      controller: this
    });
    this._oTaxDialog.addContent(oFragContent);
  }

  // Clear previous values (no bindings in fragment)
  const byFrag = (id) => sap.ui.core.Fragment.byId(oView.getId(), id);
  ["inpName","inpTaxId","inpCountry","inpStateCode","inpCreatedBy"].forEach(id => {
    const c = byFrag(id); if (c?.setValue) c.setValue("");
  });
  const selTaxType = byFrag("selTaxType"); if (selTaxType?.setSelectedKey) selTaxType.setSelectedKey("");
  const selStatus  = byFrag("selStatus1"); if (selStatus?.setSelectedKey)  selStatus.setSelectedKey(""); // matches fragment
  const dpFrom     = byFrag("dpEffectiveFrom"); if (dpFrom?.setValue) dpFrom.setValue("");
  const dpTo       = byFrag("dpEffectiveTo");   if (dpTo?.setValue)   dpTo.setValue("");
  const dtp        = byFrag("dtpCreatedAt");    if (dtp?.setValue)    dtp.setValue("");

  this._oTaxDialog.open();
},


/** Read values from fragment and create TaxIds via OData V4 */

_saveTax: async function () {
  
const sViewId = this.getView().getId(); // call getId()
  const byFrag  = (id) => sap.ui.core.Fragment.byId(sViewId, id);

  const name          = byFrag("inpName")?.getValue?.().trim() || "";
  const taxType       = byFrag("selTaxType")?.getSelectedKey?.() || "";
  const taxId         = byFrag("inpTaxId")?.getValue?.().trim() || "";
  const country       = (byFrag("inpCountry")?.getValue?.().trim() || "").toUpperCase();
  const stateCode     = byFrag("inpStateCode")?.getValue?.().trim() || "";
  const effectiveFrom = byFrag("dpEffectiveFrom")?.getValue?.() || "";
  const effectiveTo   = byFrag("dpEffectiveTo")?.getValue?.() || "";
  const status        = byFrag("selStatus1")?.getSelectedKey?.() || ""; // matches fragment
  const createdAt     = byFrag("dtpCreatedAt")?.getValue?.() || "";


  const errs = [];
  if (!name)    errs.push("Name is required.");
  if (!taxType) errs.push("Tax Type is required.");
  if (!taxId)   errs.push("Tax ID is required.");
  if (!country) errs.push("Country (ISO-2) is required.");
  if (country && !/^[A-Z]{2}$/.test(country)) errs.push("Country must be ISO-2 (e.g., IN, US).");
  if (!status)  errs.push("Status is required.");
  if (effectiveFrom && effectiveTo && new Date(effectiveFrom) > new Date(effectiveTo)) {
    errs.push("Effective From cannot be later than Effective To.");
  }
  if (errs.length) {
    sap.m.MessageBox.error("Please fix the following:\n\n" + errs.join("\n"));
    return;
  }

  const payload = {
    ID: this._uuid(),
    name,
    taxType,
    taxId,
    country,
    stateCode,
    effectiveFrom: effectiveFrom || null,
    effectiveTo:   effectiveTo   || null,
    status,
    createdAt: createdAt || new Date().toISOString(),
    createdBy_ID: window.sessionStorage.getItem("loggedUserId") || undefined
  };

  try {
    const oModel = this.getView().getModel();  // OData V4 model
    const oCtx   = oModel.bindList("/TaxIds").create(payload);
    await oCtx.created();
    sap.m.MessageToast.show("Tax ID saved successfully.");
    this._oTaxDialog.close();
  } catch (e) {
    sap.m.MessageBox.error("Failed to save Tax ID: " + (e.message || e));
  }
},


/** UUID helper */
_uuid: function () {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
    const r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
},




/** ============ ACCOUNT UPDATE HANDLERS ============ **/

onSaveAccountUpdate: async function () {
  const oModel = this.getView().getModel();
  try {
    if (!oModel.hasPendingChanges()) {
      sap.m.MessageToast.show("No changes to save.");
      return;
    }
    await oModel.submitBatch("$auto");
    sap.m.MessageToast.show("Account updated successfully.");
    const oDialog = sap.ui.core.Fragment.byId(this.getView().getId() + "-accUpd", "updateAccountDialog")
                  || this.byId("updateAccountDialog"); // fallback if no fragment ID prefix
    oDialog && oDialog.close();
  } catch (e) {
    sap.m.MessageBox.error("Update failed: " + (e.message || e));
  }
},

onCancelAccountUpdate: function () {
  const oModel = this.getView().getModel();
  if (oModel.hasPendingChanges()) { oModel.resetChanges(); }
  const oDialog = sap.ui.core.Fragment.byId(this.getView().getId() + "-accUpd", "updateAccountDialog")
                || this.byId("updateAccountDialog");
  oDialog && oDialog.close();
},

onDeleteAccountUpdate: function () {
  // Assumes you stored the row context when opening the dialog (e.g., this._accUpdateCtx)
  if (!this._accUpdateCtx) {
    sap.m.MessageBox.warning("No account selected to delete.");
    return;
  }
  sap.m.MessageBox.confirm("Delete this account?", {
    actions: [sap.m.MessageBox.Action.YES, sap.m.MessageBox.Action.NO],
    onClose: async (sAction) => {
      if (sAction === sap.m.MessageBox.Action.YES) {
        try {
          await this._accUpdateCtx.delete("$auto");
          sap.m.MessageToast.show("Account deleted.");
          const oDialog = sap.ui.core.Fragment.byId(this.getView().getId() + "-accUpd", "updateAccountDialog")
                        || this.byId("updateAccountDialog");
          oDialog && oDialog.close();
        } catch (e) {
          sap.m.MessageBox.error("Delete failed: " + (e.message || e));
        }
      }
    }
  });
},

/** ============ TAX UPDATE HANDLERS ============ **/

onSaveTaxUpdate: async function () {
  const oModel = this.getView().getModel();
  try {
    if (!oModel.hasPendingChanges()) {
      sap.m.MessageToast.show("No changes to save.");
      return;
    }
    await oModel.submitBatch("$auto");
    sap.m.MessageToast.show("Tax ID updated successfully.");
    const oDialog = sap.ui.core.Fragment.byId(this.getView().getId() + "-taxUpd", "updateTaxDialog")
                  || this.byId("updateTaxDialog");
    oDialog && oDialog.close();
  } catch (e) {
    sap.m.MessageBox.error("Update failed: " + (e.message || e));
  }
},

onCancelTaxUpdate: function () {
  const oModel = this.getView().getModel();
  if (oModel.hasPendingChanges()) { oModel.resetChanges(); }
  const oDialog = sap.ui.core.Fragment.byId(this.getView().getId() + "-taxUpd", "updateTaxDialog")
                || this.byId("updateTaxDialog");
  oDialog && oDialog.close();
},

onDeleteTaxUpdate: function () {
  if (!this._taxUpdateCtx) {
    sap.m.MessageBox.warning("No Tax ID selected to delete.");
    return;
  }
  sap.m.MessageBox.confirm("Delete this Tax ID?", {
    actions: [sap.m.MessageBox.Action.YES, sap.m.MessageBox.Action.NO],
    onClose: async (sAction) => {
      if (sAction === sap.m.MessageBox.Action.YES) {
        try {
          await this._taxUpdateCtx.delete("$auto");
          sap.m.MessageToast.show("Tax ID deleted.");
          const oDialog = sap.ui.core.Fragment.byId(this.getView().getId() + "-taxUpd", "updateTaxDialog")
                        || this.byId("updateTaxDialog");
          oDialog && oDialog.close();
        } catch (e) {
          sap.m.MessageBox.error("Delete failed: " + (e.message || e));
        }
      }
    }
  });
},

onUpdateBankAccount: async function (oEvent) {
  
  const oItem = oEvent.getParameter("listItem");   // ColumnListItem
  const oCtx  = oItem.getBindingContext();

  // Lazy-load the fragment, addDependent, bind element to context, then open
  const oView = this.getView();
  if (!this._pAccUpdDialog) {
    this._pAccUpdDialog = sap.ui.core.Fragment.load({
      id: oView.getId() + "-accUpd",
      name: "project1.view.bankaccountUpdate",
      type: "XML",
      controller: this
    }).then((oDialog) => { oView.addDependent(oDialog); return oDialog; });
  }
  const oDialog = await this._pAccUpdDialog;
  this._accUpdateCtx = oCtx;
  oDialog.bindElement({ path: oCtx.getPath(), parameters: { $$updateGroupId: "$auto" } });
  oDialog.open();
},



onUpdatetax: async function (oEvent) {
  const oView = this.getView();

  const oItem = oEvent.getParameter("listItem");   // ColumnListItem
  const oCtx  = oItem.getBindingContext();

  // defensive guard
  if (!oCtx || typeof oCtx.getPath !== "function") {
    sap.m.MessageBox.error("No bound row context found for Tax ID update.");
    return;
  }

  // lazy-load (or reuse) the dialog fragment
  if (!this._pTaxUpdDialog) {
    this._pTaxUpdDialog = sap.ui.core.Fragment.load({
      id: oView.getId() + "-taxUpd",
      name: "project1.view.taxUpdate",
      type: "XML",
      controller: this
    }).then((oDialog) => {
      oView.addDependent(oDialog);
      return oDialog;
    });
  }

  const oDialog = await this._pTaxUpdDialog;

  // remember the context for delete handlers, etc.
  this._taxUpdateCtx = oCtx;

  // bind dialog to the selected row (OData V4 two‑way by default)
  oDialog.bindElement({
    path: oCtx.getPath(),
    parameters: { $$updateGroupId: "$auto" }
  });

  oDialog.open();
}



});
});