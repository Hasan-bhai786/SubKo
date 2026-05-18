import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView } from 'react-native';

// Floating Pill Component
const FloatingPill = ({ text, bg, color, top, right, left, rotate }: any) => (
    <View style={[styles.pill, { backgroundColor: bg, top, right, left, transform: [{ rotate }] }]}>
        <Text style={[styles.pillText, { color }]}>{text}</Text>
    </View>
);

export default function WelcomeScreen({ navigation }: any) {
    return (
        <SafeAreaView style={styles.container}>
            {/* Background Flower Shape */}
            <Text style={[styles.flower, { top: '12%', right: -30 }]}>✿</Text>
            
            {/* Floating Pills/Badges */}
            <FloatingPill text="Advertising" bg="#A1F480" color="#000" top="8%" left={110} rotate="-15deg" />
            <FloatingPill text="Design" bg="#5A3AFF" color="#FFF" top="41%" right={20} rotate="10deg" />
            <FloatingPill text="Marketing" bg="#000000" color="#FFF" top="55%" right={0} rotate="-10deg" />
            <FloatingPill text="Illustration" bg="#A1F480" color="#000" top="68%" left={130} rotate="-10deg" />

            {/* Curved Arrow */}
            <Text style={[styles.arrow, { bottom: 100, right: 80 }]}>⤵</Text>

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
    container: { 
        flex: 1, 
        backgroundColor: '#8B5CF6',
        position: 'relative',
        overflow: 'hidden'
    },
    flower: { 
        position: 'absolute', 
        fontSize: 200, 
        color: '#E9B4FF',
        opacity: 0.9,
        zIndex: 0
    },
    arrow: {
        position: 'absolute',
        fontSize: 60,
        color: '#000000',
        transform: [{ rotate: '-20deg' }],
        zIndex: 5
    },
    pill: { 
        position: 'absolute', 
        paddingHorizontal: 16, 
        paddingVertical: 8, 
        borderRadius: 20, 
        zIndex: 5 
    },
    pillText: { 
        fontWeight: '800', 
        fontSize: 12, 
        letterSpacing: 0.5 
    },
    content: { 
        flex: 1, 
        padding: 30, 
        justifyContent: 'space-between', 
        zIndex: 10,
        paddingBottom: 40, 
        paddingTop: 60 
    },
    headerContainer: { 
        position: 'relative',
        marginTop: 20
    },
    title: { 
        fontSize: 56, 
        fontWeight: '900', 
        color: '#FFFFFF', 
        lineHeight: 64, 
        letterSpacing: -1 
    },
    highlightWrapper: { 
        backgroundColor: '#FFFFFF', 
        alignSelf: 'flex-start', 
        paddingHorizontal: 12, 
        paddingVertical: 4,
        marginVertical: 4,
        borderRadius: 4
    },
    highlightText: { 
        fontSize: 56, 
        fontWeight: '900', 
        color: '#000000', 
        lineHeight: 64, 
        letterSpacing: -1 
    },
    btnContainer: { 
        gap: 15,
        marginTop: 20
    },
    primaryBtn: { 
        backgroundColor: '#FFFFFF', 
        height: 60, 
        borderRadius: 30, 
        justifyContent: 'center', 
        alignItems: 'center' 
    },
    primaryBtnTxt: { 
        color: '#000000', 
        fontSize: 17, 
        fontWeight: '700'
    },
    secondaryBtn: { 
        height: 60, 
        borderRadius: 30, 
        justifyContent: 'center', 
        alignItems: 'center', 
        borderWidth: 2, 
        borderColor: '#FFFFFF' 
    },
    secondaryBtnTxt: { 
        color: '#FFFFFF', 
        fontSize: 17, 
        fontWeight: '700'
    },
});
