
using {vendor as db} from '../db/schema.cds';

service VendorService @(path: '/vendor') {
    entity userdetails as projection on db.userdetails;
    entity Vendors as projection on db.Vendors{
        ID,
        vendorName,
        email,
        phone,
        companyName,
        category,
        address,
        city,
        state,
        zip,
        taxId,
        bankAccount,
        ifsc,
        status,
        createdAt,
        createdBy // ✅ Include association
      

    };
     entity Accounts as projection on db.Accounts;
     entity TaxIds as projection on db.TaxIds;



}

service AuthService {
    action login(email: String, password: String) returns { message: String; token: String; };    
}

