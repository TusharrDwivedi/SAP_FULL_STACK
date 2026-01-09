
sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/m/MessageBox",
    "sap/ui/core/UIComponent"
], function (Controller, MessageBox, UIComponent) {
    "use strict";

    return Controller.extend("project1.controller.registration", {
        onInit: function () {
        
        },

        

        onSubmit: function () {
            var name = this.byId("name").getValue();
            var email = this.byId("email").getValue();
            var password = this.byId("password").getValue();

            var oModel = this.getView().getModel();
            var oContext = oModel.bindList("/userdetails").create({
                name: name,
                email: email,
                password: password
            });

            oContext.created()
                .then(() => {
                    // Optional: clear the form
                    this.byId("name").setValue("");
                    this.byId("email").setValue("");
                    this.byId("password").setValue("");

                    // Route to Login page
                    UIComponent.getRouterFor(this).navTo("RouteView1");
                })
                .catch((err) => {
                    MessageBox.error("Error saving data.");
                    /* eslint-disable no-console */
                    console.error("error adding item ", err);
                    /* eslint-enable no-console */
                });
        }
    });
});
