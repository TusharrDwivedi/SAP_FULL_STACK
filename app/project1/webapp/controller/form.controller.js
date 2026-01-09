
sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/m/MessageBox",
    "sap/m/MessageToast"
], function (Controller, MessageBox, MessageToast) {
    "use strict";

    return Controller.extend("project1.controller.form", {
        onInit: function () {},

        onSubmitForm: function () {
            // Collect values
            var vendorName  = this.byId("vendorName").getValue();
            var email       = this.byId("email1").getValue();
            var phone       = this.byId("phone1").getValue();
            var companyName = this.byId("companyName1").getValue();
              var categoryKey  = this.byId("companyCategory").getSelectedKey();
            var address     = this.byId("address").getValue();
            var city        = this.byId("city1").getValue();
            var state       = this.byId("state1").getValue();
            var zip         = this.byId("zip").getValue();
            var taxId       = this.byId("taxId1").getValue();
            var bankAccount = this.byId("bankAccount").getValue();
            var ifsc        = this.byId("ifsc").getValue();
            var userId = window.sessionStorage.getItem("loggedUserId");

            // Validate mandatory fields
            if (!vendorName || !email || !companyName) {
                MessageBox.error("Please fill Vendor Name, Email, and Company Name.");
                return;
            }

            // Get OData V4 model
            var oModel = this.getView().getModel();
            if (!oModel) {
                MessageBox.error("Data model not found. Check Component.js for model setup.");
                return;
            }

            // Create new vendor entry
            var oContext = oModel.bindList("/Vendors").create({
                vendorName: vendorName,
                email: email,
                phone: phone,
                companyName: companyName,
                category     : categoryKey,
                address: address,
                city: city,
                state: state,
                zip: zip,
                taxId: taxId,
                bankAccount: bankAccount,
                ifsc: ifsc,
                status: "Pending",
                createdAt: new Date().toISOString(),
                createdBy_ID: userId
            });

            // Handle success/error
            oContext.created().then(function () {
                MessageToast.show("Vendor registered successfully!");
                // Navigate back to dashboard
                sap.ui.core.UIComponent.getRouterFor(this).navTo("dashboard");
            }.bind(this)).catch(function (err) {
                MessageBox.error("Error saving vendor: " + err.message);
            });
        },

        onCancel: function () {
            sap.ui.core.UIComponent.getRouterFor(this).navTo("dashboard");
        }
    });
})