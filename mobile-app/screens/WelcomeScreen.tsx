import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView } from 'react-native';

export default function WelcomeScreen({ navigation }: any) {
    return (
        <SafeAreaView style={styles.container}>
            {/* Corner decorations - away from text */}
            <Text style={[styles.doodle, { top: 20, right: 10, fontSize: 60, color: '#D8AEFF' }]}>✿</Text>
            <Text style={[styles.doodle, { top: 80, right: 60, fontSize: 40, color: '#A1F480' }]}>✺</Text>
            <Text style={[styles.doodle, { bottom: 120, right: 20, fontSize: 50, color: '#D8AEFF', opacity: 0.7 }]}>✿</Text>
            <Text style={[styles.doodle, { bottom: 180, left: 10, fontSize: 35, color: '#A1F480' }]}>✺</Text>

            <View style={styles.content}>
                <View style={styles.headerContainer}>
                    <Text style={styles.title}>Learn,{'\n'}grow,</Text>
                    <View style={styles.highlightWrapper}>
                        <Text style={styles.highlightText}>achieve.</Text>
                    </View>
                    <Text style={styles.title}>
                        Take{'\n'}the first{'\n'}step{'\n'}with us
                    </Text>
                </View>
                
                <View style={styles.btnContainer}>
                    <TouchableOpacity style={styles.primaryBtn} onPress={() => navigation.navigate('SignUp')} activeOpacity={0.9}>
                        <Text style={styles.primaryBtnTxt}>Get started</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.secondaryBtn} onPress={() => navigation.navigate('Login')} activeOpacity={0.9}>
                        <Text style={styles.secondaryBtnTxt}>Log in to account</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#8B75F3', position: 'relative' },
    doodle: { position: 'absolute', opacity: 0.5 },
    content: { flex: 1, padding: 30, justifyContent: 'space-between', paddingBottom: 40, paddingTop: 40 },
    headerContainer: { position: 'relative' },
    title: { fontSize: 60, fontWeight: '900', color: '#FFFFFF', lineHeight: 68, letterSpacing: -1 },
    highlightWrapper: { backgroundColor: '#FFFFFF', alignSelf: 'flex-start', paddingHorizontal: 8, marginVertical: 2 },
    highlightText: { fontSize: 60, fontWeight: '900', color: '#000000', lineHeight: 68, letterSpacing: -1 },
    btnContainer: { gap: 15 },
    primaryBtn: { backgroundColor: '#FFFFFF', height: 65, borderRadius: 32, justifyContent: 'center', alignItems: 'center' },
    primaryBtnTxt: { color: '#000000', fontSize: 18, fontWeight: '900', letterSpacing: -0.5 },
    secondaryBtn: { height: 65, borderRadius: 32, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#FFFFFF' },
    secondaryBtnTxt: { color: '#FFFFFF', fontSize: 18, fontWeight: '900', letterSpacing: -0.5 },
});
