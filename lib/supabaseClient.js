// Mock Supabase Client for Dummy Data
// This completely replaces the real Supabase client and uses LocalStorage.

class DummySupabaseClient {
  constructor() {
    this.auth = {
      signInWithPassword: async ({ email, password }) => {
        return { data: { user: { id: "1", email } }, error: null };
      },
      signOut: async () => {
        return { error: null };
      },
      getSession: async () => {
        return { data: { session: { user: { id: "1", email: "dummy@example.com" } } }, error: null };
      },
      onAuthStateChange: (cb) => {
        return { data: { subscription: { unsubscribe: () => {} } } };
      }
    };

    this.storage = {
      from: (bucket) => ({
        upload: async (path, file, opts) => {
          return { data: { path }, error: null };
        },
        getPublicUrl: (path) => {
          return { data: { publicUrl: `https://dummy.example.com/${bucket}/${path}` } };
        }
      })
    };
  }

  from(table) {
    return new DummyQueryBuilder(table);
  }
}

class DummyQueryBuilder {
  constructor(table) {
    this.table = table;
    this._select = "*";
    this._filters = [];
    this._order = null;
    this._limit = null;
    this._updates = null;
    this._isDelete = false;
    this._isSingle = false;
    this._isCount = false;
    this._insertRows = null;
  }

  _getDb() {
    if (typeof window === "undefined") return {};
    const state = localStorage.getItem("dummy_db_state");
    return state ? JSON.parse(state) : {};
  }

  _saveDb(db) {
    if (typeof window === "undefined") return;
    localStorage.setItem("dummy_db_state", JSON.stringify(db));
  }

  select(columns = "*", options = {}) {
    this._select = columns;
    if (options && options.count) {
      this._isCount = true;
    }
    return this;
  }

  insert(rows) {
    this._insertRows = rows;
    return this;
  }

  update(updates) {
    this._updates = updates;
    return this; 
  }

  delete() {
    this._isDelete = true;
    return this; 
  }

  // Chainable filter methods
  eq(column, value) {
    this._filters.push({ type: 'eq', column, value });
    return this;
  }

  in(column, values) {
    this._filters.push({ type: 'in', column, value: values });
    return this;
  }

  not(column, operator, value) {
    this._filters.push({ type: 'not', column, operator, value });
    return this;
  }
  
  is(column, value) {
    this._filters.push({ type: 'is', column, value });
    return this;
  }
  
  or(query) {
    // Basic unsupported mock
    return this;
  }

  order(column, options = { ascending: true }) {
    this._order = { column, ascending: options.ascending !== false };
    return this;
  }

  limit(count) {
    this._limit = count;
    return this;
  }

  single() {
    this._isSingle = true;
    return this;
  }

  // Execution method that triggers the async resolution (implements Promise interface)
  then(onFulfilled, onRejected) {
    // When awaited, we execute the query
    const promise = new Promise((resolve) => {
      setTimeout(() => {
        const db = this._getDb();

        // Handle Insert
        if (this._insertRows) {
          if (!db[this.table]) db[this.table] = [];
          const toInsert = Array.isArray(this._insertRows) ? this._insertRows : [this._insertRows];
          
          const inserted = toInsert.map(row => {
            const newId = db[this.table].length > 0 ? Math.max(...db[this.table].map(r => r.id || 0)) + 1 : 1;
            const newRow = { id: newId, ...row };
            db[this.table].push(newRow);
            return newRow;
          });
          
          this._saveDb(db);
          if (this._isSingle) {
            return resolve({ data: inserted[0], error: null });
          }
          return resolve({ data: inserted, error: null });
        }

        let data = db[this.table] || [];

        // Determine which rows match the filters
        const matchingIndices = [];
        const filteredData = data.filter((row, index) => {
          let matches = true;
          for (const filter of this._filters) {
            let val = row[filter.column];
            if (val === undefined) val = null;
            
            switch (filter.type) {
              case 'eq':
                if (val !== filter.value) matches = false;
                break;
              case 'in':
                if (!Array.isArray(filter.value) || !filter.value.includes(val)) matches = false;
                break;
              case 'is':
                if (val !== filter.value) matches = false;
                break;
              case 'not':
                if (filter.operator === 'is') {
                  if (val === filter.value) matches = false;
                } else {
                  if (val === filter.value) matches = false;
                }
                break;
            }
          }
          if (matches) matchingIndices.push(index);
          return matches;
        });

        // Handle Delete
        if (this._isDelete) {
          const newData = data.filter((_, idx) => !matchingIndices.includes(idx));
          db[this.table] = newData;
          this._saveDb(db);
          let resultData = filteredData;
          if (this._isCount) return resolve({ data: resultData, count: resultData.length, error: null });
          if (this._isSingle) {
            if (resultData.length === 0) return resolve({ data: null, error: { message: "No rows" } });
            return resolve({ data: resultData[0], error: null });
          }
          return resolve({ data: resultData, error: null });
        }

        // Handle Update
        if (this._updates) {
          const updatedRows = [];
          for (const idx of matchingIndices) {
            db[this.table][idx] = { ...db[this.table][idx], ...this._updates };
            updatedRows.push(db[this.table][idx]);
          }
          this._saveDb(db);
          let resultData = updatedRows;
          if (this._isCount) return resolve({ data: resultData, count: resultData.length, error: null });
          if (this._isSingle) {
            if (resultData.length === 0) return resolve({ data: null, error: { message: "No rows" } });
            return resolve({ data: resultData[0], error: null });
          }
          return resolve({ data: resultData, error: null });
        }

        // Handle Select
        let resultData = [...filteredData];
        if (this._order) {
          resultData.sort((a, b) => {
            const valA = a[this._order.column];
            const valB = b[this._order.column];
            if (valA < valB) return this._order.ascending ? -1 : 1;
            if (valA > valB) return this._order.ascending ? 1 : -1;
            return 0;
          });
        }
        if (this._limit !== null) {
          resultData = resultData.slice(0, this._limit);
        }

        if (this._isCount) {
          return resolve({ data: resultData, count: resultData.length, error: null });
        }

        if (this._isSingle) {
          if (resultData.length === 0) {
            return resolve({ data: null, error: { message: "JSON object requested, multiple (or no) rows returned" } });
          } else {
            return resolve({ data: resultData[0], error: null });
          }
        }

        resolve({ data: resultData, error: null });
      }, 50);
    });
    
    return promise.then(onFulfilled, onRejected);
  }
}

// Override the original supabase export with our dummy mock
export const supabase = new DummySupabaseClient();
