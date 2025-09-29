(define-constant ERR-NOT-AUTHORIZED u100)
(define-constant ERR-INVALID-DNA-HASH u101)
(define-constant ERR-INVALID-SPECIES-NAME u102)
(define-constant ERR-INVALID-SAMPLE-ID u103)
(define-constant ERR-INVALID-COLLECTION-DATE u104)
(define-constant ERR-INVALID-LOCATION u105)
(define-constant ERR-DNA-ALREADY-EXISTS u106)
(define-constant ERR-DNA-NOT-FOUND u107)
(define-constant ERR-INVALID-TIMESTAMP u108)
(define-constant ERR-AUTHORITY-NOT-VERIFIED u109)
(define-constant ERR-INVALID-UPDATE-PARAM u110)
(define-constant ERR-MAX-RECORDS-EXCEEDED u111)
(define-constant ERR-INVALID-STATUS u112)

(define-data-var contract-admin principal tx-sender)
(define-data-var authority-contract (optional principal) none)
(define-data-var max-records uint u10000)
(define-data-var next-record-id uint u0)
(define-data-var registration-fee uint u500)

(define-map dna-records
  { dna-hash: (string-ascii 64) }
  { record-id: uint, species-name: (string-ascii 100), sample-id: (string-ascii 50), collection-date: (string-ascii 10), collection-location: (string-ascii 100), registered-by: principal, timestamp: uint, status: bool }
)

(define-map dna-by-id
  { record-id: uint }
  { dna-hash: (string-ascii 64), species-name: (string-ascii 100), sample-id: (string-ascii 50), collection-date: (string-ascii 10), collection-location: (string-ascii 100), registered-by: principal, timestamp: uint, status: bool }
)

(define-map dna-updates
  { record-id: uint }
  { dna-hash: (string-ascii 64), species-name: (string-ascii 100), sample-id: (string-ascii 50), update-timestamp: uint, updater: principal }
)

(define-read-only (get-dna-details (dna-hash (string-ascii 64)))
  (map-get? dna-records { dna-hash: dna-hash })
)

(define-read-only (get-dna-by-id (record-id uint))
  (map-get? dna-by-id { record-id: record-id })
)

(define-read-only (get-dna-update (record-id uint))
  (map-get? dna-updates { record-id: record-id })
)

(define-read-only (get-record-count)
  (ok (var-get next-record-id))
)

(define-read-only (is-dna-registered (dna-hash (string-ascii 64)))
  (is-some (map-get? dna-records { dna-hash: dna-hash }))
)

(define-read-only (verify-dna (dna-hash (string-ascii 64)))
  (match (map-get? dna-records { dna-hash: dna-hash })
    record (ok { exists: true, species-name: (get species-name record), sample-id: (get sample-id record), registered-by: (get registered-by record) })
    (ok { exists: false, species-name: "", sample-id: "", registered-by: tx-sender })
  )
)

(define-private (validate-dna-hash (dna-hash (string-ascii 64)))
  (if (and (> (len dna-hash) u0) (<= (len dna-hash) u64))
      (ok true)
      (err ERR-INVALID-DNA-HASH))
)

(define-private (validate-species-name (name (string-ascii 100)))
  (if (and (> (len name) u0) (<= (len name) u100))
      (ok true)
      (err ERR-INVALID-SPECIES-NAME))
)

(define-private (validate-sample-id (sample-id (string-ascii 50)))
  (if (and (> (len sample-id) u0) (<= (len sample-id) u50))
      (ok true)
      (err ERR-INVALID-SAMPLE-ID))
)

(define-private (validate-collection-date (date (string-ascii 10)))
  (if (is-eq (len date) u10)
      (ok true)
      (err ERR-INVALID-COLLECTION-DATE))
)

(define-private (validate-location (location (string-ascii 100)))
  (if (and (> (len location) u0) (<= (len location) u100))
      (ok true)
      (err ERR-INVALID-LOCATION))
)

(define-private (validate-timestamp (ts uint))
  (if (>= ts block-height)
      (ok true)
      (err ERR-INVALID-TIMESTAMP))
)

(define-private (validate-principal (p principal))
  (if (not (is-eq p 'SP000000000000000000002Q6VF78))
      (ok true)
      (err ERR-NOT-AUTHORIZED))
)

(define-public (set-authority-contract (contract-principal principal))
  (begin
    (try! (validate-principal contract-principal))
    (asserts! (is-none (var-get authority-contract)) (err ERR-AUTHORITY-NOT-VERIFIED))
    (var-set authority-contract (some contract-principal))
    (ok true)
  )
)

(define-public (set-registration-fee (new-fee uint))
  (begin
    (asserts! (is-some (var-get authority-contract)) (err ERR-AUTHORITY-NOT-VERIFIED))
    (var-set registration-fee new-fee)
    (ok true)
  )
)

(define-public (set-max-records (new-max uint))
  (begin
    (asserts! (> new-max u0) (err ERR-INVALID-UPDATE-PARAM))
    (asserts! (is-some (var-get authority-contract)) (err ERR-AUTHORITY-NOT-VERIFIED))
    (var-set max-records new-max)
    (ok true)
  )
)

(define-public (register-dna (dna-hash (string-ascii 64)) (species-name (string-ascii 100)) (sample-id (string-ascii 50)) (collection-date (string-ascii 10)) (collection-location (string-ascii 100)))
  (let ((record-id (var-get next-record-id))
        (max-records-allowed (var-get max-records))
        (authority (var-get authority-contract)))
    (asserts! (< record-id max-records-allowed) (err ERR-MAX-RECORDS-EXCEEDED))
    (try! (validate-dna-hash dna-hash))
    (try! (validate-species-name species-name))
    (try! (validate-sample-id sample-id))
    (try! (validate-collection-date collection-date))
    (try! (validate-location collection-location))
    (asserts! (is-none (map-get? dna-records { dna-hash: dna-hash })) (err ERR-DNA-ALREADY-EXISTS))
    (asserts! (is-some authority) (err ERR-AUTHORITY-NOT-VERIFIED))
    (try! (stx-transfer? (var-get registration-fee) tx-sender (unwrap! authority (err ERR-AUTHORITY-NOT-VERIFIED))))
    (map-set dna-records { dna-hash: dna-hash }
      { record-id: record-id, species-name: species-name, sample-id: sample-id, collection-date: collection-date, collection-location: collection-location, registered-by: tx-sender, timestamp: block-height, status: true })
    (map-set dna-by-id { record-id: record-id }
      { dna-hash: dna-hash, species-name: species-name, sample-id: sample-id, collection-date: collection-date, collection-location: collection-location, registered-by: tx-sender, timestamp: block-height, status: true })
    (var-set next-record-id (+ record-id u1))
    (print { event: "dna-registered", record-id: record-id, dna-hash: dna-hash })
    (ok record-id)
  )
)

(define-public (update-dna-record (record-id uint) (new-dna-hash (string-ascii 64)) (new-species-name (string-ascii 100)) (new-sample-id (string-ascii 50)))
  (let ((record (map-get? dna-by-id { record-id: record-id })))
    (match record
      dna
        (begin
          (asserts! (is-eq (get registered-by dna) tx-sender) (err ERR-NOT-AUTHORIZED))
          (try! (validate-dna-hash new-dna-hash))
          (try! (validate-species-name new-species-name))
          (try! (validate-sample-id new-sample-id))
          (asserts! (is-none (map-get? dna-records { dna-hash: new-dna-hash })) (err ERR-DNA-ALREADY-EXISTS))
          (map-delete dna-records { dna-hash: (get dna-hash dna) })
          (map-set dna-records { dna-hash: new-dna-hash }
            { record-id: record-id, species-name: new-species-name, sample-id: new-sample-id, collection-date: (get collection-date dna), collection-location: (get collection-location dna), registered-by: (get registered-by dna), timestamp: block-height, status: (get status dna) })
          (map-set dna-by-id { record-id: record-id }
            { dna-hash: new-dna-hash, species-name: new-species-name, sample-id: new-sample-id, collection-date: (get collection-date dna), collection-location: (get collection-location dna), registered-by: (get registered-by dna), timestamp: block-height, status: (get status dna) })
          (map-set dna-updates { record-id: record-id }
            { dna-hash: new-dna-hash, species-name: new-species-name, sample-id: new-sample-id, update-timestamp: block-height, updater: tx-sender })
          (print { event: "dna-updated", record-id: record-id, dna-hash: new-dna-hash })
          (ok true)
        )
      (err ERR-DNA-NOT-FOUND)
    )
  )
)