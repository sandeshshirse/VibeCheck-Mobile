# College email verification

Enrollment requires a server-owned, unexpired `collegeEmailVerifications/{uid}` proof whose email domain matches the trusted college directory. Client access is denied. Email delivery and confirmation handlers are not implemented; emulator tests seed proof documents through Admin SDK only. Google account email verification is not accepted as college email verification.
