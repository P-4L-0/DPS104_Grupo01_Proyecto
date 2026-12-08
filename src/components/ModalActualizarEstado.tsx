import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  COLORS,
  ESTADOS_ORDENADOS,
  getEstadoInfo,
  type Issue,
  type IssueStatus,
} from '../data/issues';

interface ModalActualizarEstadoProps {
  reporte: Issue | null;
  visible: boolean;
  onCerrar: () => void;
  onGuardar: (id: string, nuevoEstado: IssueStatus, nota: string) => void;
}

export default function ModalActualizarEstado({
  reporte,
  visible,
  onCerrar,
  onGuardar,
}: ModalActualizarEstadoProps) {
  const [estado, setEstado] = useState<IssueStatus>('reported');
  const [nota, setNota] = useState('');
  const [enviando, setEnviando] = useState(false);

  // Sincroniza el estado inicial solo cuando se abre el modal o cambia el ID del reporte
  useEffect(() => {
    if (visible && reporte) {
      setEstado(reporte.status);
      setNota('');
      setEnviando(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, reporte?.id]);

  function cerrar() {
    if (enviando) return;
    setNota('');
    onCerrar();
  }

  async function guardar() {
    if (!reporte || !nota.trim() || enviando) return;
    setEnviando(true);
    try {
      await onGuardar(reporte.id, estado, nota.trim());
      setNota('');
      onCerrar();
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={cerrar}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <Text style={styles.eyebrow}>MODO ADMINISTRADOR</Text>
          <Text style={styles.modalTitle}>Actualizar reporte</Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {reporte?.title}
          </Text>

          <Text style={styles.label}>Estado del reporte</Text>
          {ESTADOS_ORDENADOS.map((item) => {
            const info = getEstadoInfo(item);
            const seleccionado = estado === item;
            return (
              <Pressable
                key={item}
                disabled={enviando}
                onPress={() => setEstado(item)}
                style={[styles.statusOption, seleccionado && styles.statusSelected]}
              >
                <View
                  style={[
                    styles.statusDot,
                    { backgroundColor: info.color },
                  ]}
                />
                <Text style={styles.statusText}>{info.label}</Text>
                <View style={[styles.radio, seleccionado && styles.radioSelected]} />
              </Pressable>
            );
          })}

          <Text style={styles.label}>Nota de actividad</Text>
          <TextInput
            value={nota}
            onChangeText={setNota}
            editable={!enviando}
            placeholder="Gestión realizada o próximo paso"
            placeholderTextColor="#465267"
            multiline
            style={styles.textarea}
          />

          <View style={styles.modalActions}>
            <Pressable
              style={[styles.cancel, enviando && { opacity: 0.5 }]}
              onPress={cerrar}
              disabled={enviando}
            >
              <Text style={styles.cancelText}>Cancelar</Text>
            </Pressable>
            <Pressable
              disabled={!nota.trim() || enviando}
              style={[styles.save, (!nota.trim() || enviando) && { opacity: 0.5 }]}
              onPress={guardar}
            >
              <Text style={styles.saveText}>
                {enviando ? 'Guardando...' : 'Guardar actualización'}
              </Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: '#000000bb',
  },
  sheet: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderWidth: 1,
    borderColor: '#303949',
    padding: 20,
    paddingBottom: 30,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#3a4658',
    alignSelf: 'center',
    marginBottom: 20,
  },
  eyebrow: {
    color: COLORS.sky,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.3,
  },
  modalTitle: {
    color: COLORS.text,
    fontSize: 23,
    fontWeight: '900',
    marginTop: 5,
  },
  subtitle: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 6,
  },
  label: {
    color: COLORS.soft,
    fontSize: 10,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginTop: 21,
    marginBottom: 8,
  },
  statusOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    marginBottom: 8,
  },
  statusSelected: {
    borderColor: COLORS.blue,
    backgroundColor: '#2f75ff15',
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  statusText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '800',
    flex: 1,
  },
  radio: {
    width: 17,
    height: 17,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: '#465267',
  },
  radioSelected: {
    borderColor: COLORS.blue,
    backgroundColor: COLORS.blue,
  },
  textarea: {
    color: COLORS.text,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    padding: 13,
    fontSize: 14,
    height: 105,
    textAlignVertical: 'top',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 22,
  },
  cancel: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    padding: 13,
    alignItems: 'center',
  },
  cancelText: {
    color: COLORS.soft,
    fontSize: 12,
    fontWeight: '800',
  },
  save: {
    flex: 1.5,
    backgroundColor: COLORS.blue,
    borderRadius: 11,
    padding: 13,
    alignItems: 'center',
  },
  saveText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '900',
  },
});
