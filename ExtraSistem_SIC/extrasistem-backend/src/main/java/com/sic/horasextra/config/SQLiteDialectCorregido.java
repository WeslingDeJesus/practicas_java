package com.sic.horasextra.config;

import org.hibernate.community.dialect.SQLiteDialect;
import org.hibernate.community.dialect.identity.SQLiteIdentityColumnSupport;
import org.hibernate.dialect.identity.IdentityColumnSupport;

/**
 * Dialecto SQLite con las columnas identity bien declaradas. El dialecto de Hibernate 7.4
 * genera "id, ... primary key (id)" sin tipo, y SQLite solo autoincrementa (alias de rowid)
 * cuando la columna es exactamente INTEGER: sin esto los ID quedaban en NULL.
 * Las entidades declaran @Column(columnDefinition = "integer") en el id.
 */
public class SQLiteDialectCorregido extends SQLiteDialect {

    private static final IdentityColumnSupport IDENTITY = new SQLiteIdentityColumnSupport() {
        @Override
        public boolean hasDataTypeInIdentityColumn() {
            return true;
        }

        @Override
        public String getIdentityColumnString(int type) {
            return "";
        }
    };

    @Override
    public IdentityColumnSupport getIdentityColumnSupport() {
        return IDENTITY;
    }
}
