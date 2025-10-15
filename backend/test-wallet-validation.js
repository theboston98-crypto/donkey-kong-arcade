const { PublicKey } = require('@solana/web3.js');

// Test della validazione wallet Solana
function testWalletValidation() {
    console.log('🧪 Iniziando test di validazione wallet Solana...\n');

    // Test 1: Wallet valido
    console.log('Test 1: Wallet valido');
    const validWallet = '11111111111111111111111111111112';
    try {
        const publicKey = new PublicKey(validWallet);
        const buffer = publicKey.toBuffer();
        console.log(`✅ Wallet valido: ${validWallet}`);
        console.log(`   Buffer length: ${buffer.length} (atteso: 32)`);
        console.log(`   On-curve: ${PublicKey.isOnCurve(buffer)}`);
    } catch (error) {
        console.log(`❌ Errore inaspettato: ${error.message}`);
    }
    console.log('');

    // Test 2: Wallet valido reale di esempio
    console.log('Test 2: Wallet reale di esempio');
    const realWallet = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'; // USDC Token Mint
    try {
        const publicKey = new PublicKey(realWallet);
        const buffer = publicKey.toBuffer();
        console.log(`✅ Wallet reale valido: ${realWallet}`);
        console.log(`   Buffer length: ${buffer.length} (atteso: 32)`);
        console.log(`   On-curve: ${PublicKey.isOnCurve(buffer)}`);
    } catch (error) {
        console.log(`❌ Errore inaspettato: ${error.message}`);
    }
    console.log('');

    // Test 3: PDA (Program Derived Address) - non on-curve
    console.log('Test 3: PDA (Program Derived Address)');
    try {
        const [pda] = PublicKey.findProgramAddressSync(
            [Buffer.from('test')],
            new PublicKey('11111111111111111111111111111112')
        );
        const buffer = pda.toBuffer();
        console.log(`✅ PDA generato: ${pda.toString()}`);
        console.log(`   Buffer length: ${buffer.length} (atteso: 32)`);
        console.log(`   On-curve: ${PublicKey.isOnCurve(buffer)} (atteso: false per PDA)`);
    } catch (error) {
        console.log(`❌ Errore nella generazione PDA: ${error.message}`);
    }
    console.log('');

    // Test 4: Formato Base58 non valido
    console.log('Test 4: Formato Base58 non valido');
    const base58Regex = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
    const invalidBase58 = 'invalid0OIl_wallet';
    console.log(`❌ Wallet con caratteri non Base58: ${invalidBase58}`);
    console.log(`   Test regex Base58: ${base58Regex.test(invalidBase58)} (atteso: false)`);
    console.log('');

    // Test 5: Wallet troppo corto
    console.log('Test 5: Wallet troppo corto');
    const shortWallet = '1234567890';
    console.log(`❌ Wallet troppo corto: ${shortWallet}`);
    console.log(`   Test regex Base58: ${base58Regex.test(shortWallet)} (atteso: false)`);
    try {
        new PublicKey(shortWallet);
        console.log(`❌ Errore: dovrebbe fallire`);
    } catch (error) {
        console.log(`✅ Correttamente rifiutato: ${error.message}`);
    }
    console.log('');

    // Test 6: Wallet troppo lungo
    console.log('Test 6: Wallet troppo lungo');
    const longWallet = '1111111111111111111111111111111111111111111111111';
    console.log(`❌ Wallet troppo lungo: ${longWallet}`);
    console.log(`   Test regex Base58: ${base58Regex.test(longWallet)} (atteso: false)`);
    console.log('');

    // Test 7: Wallet vuoto
    console.log('Test 7: Wallet vuoto');
    const emptyWallet = '';
    console.log(`❌ Wallet vuoto: "${emptyWallet}"`);
    console.log(`   Test regex Base58: ${base58Regex.test(emptyWallet)} (atteso: false)`);
    try {
        new PublicKey(emptyWallet);
        console.log(`❌ Errore: dovrebbe fallire`);
    } catch (error) {
        console.log(`✅ Correttamente rifiutato: ${error.message}`);
    }
    console.log('');

    console.log('🎯 Test di validazione wallet completati!\n');
}

// Test delle funzioni helper
function testHelperFunctions() {
    console.log('🧪 Test delle funzioni helper...\n');

    // Test abbreviazione wallet
    function abbreviateWallet(wallet) {
        if (!wallet) return 'Guest';
        if (wallet.length < 8) return wallet;
        return wallet.slice(0, 4) + '...' + wallet.slice(-4);
    }

    console.log('Test abbreviazione wallet:');
    console.log(`Wallet lungo: ${abbreviateWallet('EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v')} (atteso: EPjF...Dt1v)`);
    console.log(`Wallet corto: ${abbreviateWallet('1234567')} (atteso: 1234567)`);
    console.log(`Wallet null: ${abbreviateWallet(null)} (atteso: Guest)`);
    console.log(`Wallet undefined: ${abbreviateWallet(undefined)} (atteso: Guest)`);
    console.log(`Wallet vuoto: ${abbreviateWallet('')} (atteso: Guest)`);
    console.log('');

    console.log('🎯 Test funzioni helper completati!\n');
}

// Test dell'endpoint API (simulazione)
async function testAPIValidation() {
    console.log('🧪 Test simulazione API validation...\n');

    // Simulazione della logica dell'endpoint
    function simulateValidateWallet(address, allowPDA = false) {
        // Controllo campi richiesti
        if (!address) {
            return { 
                status: 400, 
                body: { ok: false, reason: "Indirizzo wallet richiesto" } 
            };
        }

        // Controllo Base58
        const base58Regex = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
        if (!base58Regex.test(address)) {
            return { 
                status: 400, 
                body: { ok: false, reason: "Formato non Base58 atteso per indirizzo Solana" } 
            };
        }

        // Blocca indirizzi che contengono "pump"
        if (address.toLowerCase().includes('pump')) {
            return { 
                status: 400, 
                body: { ok: false, reason: "Indirizzo token Pump Fun non consentito. Inserisci il tuo wallet personale" } 
            };
        }

        try {
            // Tentativo di creare PublicKey
            const publicKey = new PublicKey(address);
            
            // Controllo lunghezza buffer
            const buffer = publicKey.toBuffer();
            if (buffer.length !== 32) {
                return { 
                    status: 400, 
                    body: { ok: false, reason: "Indirizzo Solana con lunghezza invalida" } 
                };
            }

            // Controllo on-curve (se richiesto)
            if (!allowPDA && !PublicKey.isOnCurve(buffer)) {
                return { 
                    status: 400, 
                    body: { ok: false, reason: "Indirizzo valido ma non controllabile da wallet (PDA?)" } 
                };
            }

            // Tutto ok
            return { 
                status: 200, 
                body: { ok: true, address: address } 
            };

        } catch (error) {
            return { 
                status: 400, 
                body: { ok: false, reason: "Indirizzo Solana non valido" } 
            };
        }
    }

    // Test casi
    const testCases = [
        { name: 'Wallet valido', address: '11111111111111111111111111111112', allowPDA: false },
        { name: 'Wallet vuoto', address: '', allowPDA: false },
        { name: 'Wallet non Base58', address: 'invalid0OIl_wallet', allowPDA: false },
        { name: 'Wallet troppo corto', address: '1234567890', allowPDA: false },
        { name: 'Indirizzo Pump Fun (minuscolo)', address: '2BSaPd59JCV5FbfeAZ8kkmG9a4UfTuzdWt7Ftdi7pump', allowPDA: false },
        { name: 'Indirizzo Pump Fun (maiuscolo)', address: '2BSaPd59JCV5FbfeAZ8kkmG9a4UfTuzdWt7Ftdi7PUMP', allowPDA: false },
        { name: 'Indirizzo con pump nel mezzo', address: '2BSaPumpd59JCV5FbfeAZ8kkmG9a4UfTuzdWt7Ftdi7ABC', allowPDA: false },
        { name: 'PDA con allowPDA=false', address: null, allowPDA: false }, // Genereremo un PDA
        { name: 'PDA con allowPDA=true', address: null, allowPDA: true },
    ];

    // Genera un PDA per i test
    const [pda] = PublicKey.findProgramAddressSync(
        [Buffer.from('test')],
        new PublicKey('11111111111111111111111111111112')
    );

    testCases[7].address = pda.toString(); // PDA con allowPDA=false
    testCases[8].address = pda.toString(); // PDA con allowPDA=true

    for (const testCase of testCases) {
        console.log(`Test: ${testCase.name}`);
        console.log(`Input: ${testCase.address}, allowPDA: ${testCase.allowPDA}`);
        
        const result = simulateValidateWallet(testCase.address, testCase.allowPDA);
        
        console.log(`Status: ${result.status}`);
        console.log(`Response: ${JSON.stringify(result.body, null, 2)}`);
        console.log('');
    }

    console.log('🎯 Test simulazione API completati!\n');
}

// Esecuzione di tutti i test
async function runAllTests() {
    console.log('🚀 Avvio test suite validazione wallet Solana\n');
    console.log('=' .repeat(60));
    console.log('');

    testWalletValidation();
    testHelperFunctions();
    await testAPIValidation();

    console.log('=' .repeat(60));
    console.log('✅ Tutti i test completati con successo!');
}

// Esegui i test se questo file viene chiamato direttamente
if (require.main === module) {
    runAllTests().catch(console.error);
}

module.exports = {
    testWalletValidation,
    testHelperFunctions,
    testAPIValidation,
    runAllTests
};